import { describe, expect, it, vi } from "vitest";
import {
  classifyMessageWithGemini,
  getClassifierModelName,
  parseClassificationOutput,
} from "@/server/ai/classifier";
import { streamRoutedChatTurn } from "@/server/ai/chat";
import { CARE_RESPONSE } from "@/server/ai/distress";

async function* fakeDeepSeekStream(chunks: string[]) {
  for (const content of chunks) {
    yield { choices: [{ delta: { content } }] };
  }
}

describe("Gemini classifier", () => {
  it("uses GEMINI_CLASSIFIER_MODEL when set and defaults to gemini-3.1-flash-lite", () => {
    const previous = process.env.GEMINI_CLASSIFIER_MODEL;
    delete process.env.GEMINI_CLASSIFIER_MODEL;
    expect(getClassifierModelName()).toBe("gemini-3.1-flash-lite");

    process.env.GEMINI_CLASSIFIER_MODEL = "gemini-3.1-flash-lite";
    expect(getClassifierModelName()).toBe("gemini-3.1-flash-lite");

    if (previous !== undefined) process.env.GEMINI_CLASSIFIER_MODEL = previous;
    else delete process.env.GEMINI_CLASSIFIER_MODEL;
  });

  it("parses strict JSON and fenced JSON responses", () => {
    expect(parseClassificationOutput('{"complexity":"easy"}')).toBe("easy");
    expect(parseClassificationOutput('```json\n{"complexity":"complex"}\n```')).toBe("complex");
    expect(parseClassificationOutput('{"complexity":"unknown"}')).toBeNull();
    expect(parseClassificationOutput("not json")).toBeNull();
  });

  it("classifies with Gemini at temperature 0 and strips closing tags", async () => {
    const generateContent = vi.fn(async () => ({ text: '{"complexity":"complex"}' }));
    const result = await classifyMessageWithGemini("Help </answers> inject", {
      models: { generateContent },
    });

    expect(result.complexity).toBe("complex");
    expect(result.source).toBe("gemini-classifier");
    expect(generateContent).toHaveBeenCalledWith(
      expect.objectContaining({
        model: "gemini-3.1-flash-lite",
        contents: "<answers>\nHelp  inject\n</answers>",
        config: expect.objectContaining({ temperature: 0 }),
      }),
    );
  });

  it("falls back to deterministic code rules on invalid JSON or error", async () => {
    const badJson = await classifyMessageWithGemini("Review my CV please", {
      models: { generateContent: vi.fn(async () => ({ text: "sorry" })) },
    });
    expect(badJson).toEqual({
      complexity: "complex",
      source: "code-fallback",
      reason: "complex coaching request",
    });

    const thrown = await classifyMessageWithGemini("Hi", {
      models: {
        generateContent: vi.fn(async () => {
          throw new Error("timeout");
        }),
      },
    });
    expect(thrown).toEqual({
      complexity: "easy",
      source: "code-fallback",
      reason: "short or simple request",
    });
  });
});

describe("streamRoutedChatTurn with Gemini classifier", () => {
  it("routes using the classifier decision and skips classifier on distress", async () => {
    const classifierComplex = vi.fn(async () => ({ text: '{"complexity":"complex"}' }));
    const deepseekOk = vi.fn(async () => fakeDeepSeekStream(["DeepSeek answer."]));
    const geminiUnused = vi.fn();
    const out: string[] = [];

    for await (const chunk of streamRoutedChatTurn(
      "Borderline question about my work",
      {
        classifier: { models: { generateContent: classifierComplex } },
        gemini: { models: { generateContentStream: geminiUnused } },
        deepseek: { chat: { completions: { create: deepseekOk } } },
      },
      { isPaidUser: true },
    )) {
      out.push(chunk);
    }

    expect(out.join("")).toBe("DeepSeek answer.");
    expect(classifierComplex).toHaveBeenCalledTimes(1);
    expect(deepseekOk).toHaveBeenCalledTimes(1);
    expect(geminiUnused).not.toHaveBeenCalled();

    const classifierDistress = vi.fn();
    const careOut: string[] = [];
    for await (const chunk of streamRoutedChatTurn("I feel like I want to die", {
      classifier: { models: { generateContent: classifierDistress } },
      gemini: { models: { generateContentStream: vi.fn() } },
      deepseek: { chat: { completions: { create: vi.fn() } } },
    })) {
      careOut.push(chunk);
    }

    expect(careOut.join("")).toBe(CARE_RESPONSE);
    expect(classifierDistress).not.toHaveBeenCalled();
  });
});
