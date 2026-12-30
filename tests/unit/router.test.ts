import { describe, expect, it, vi } from "vitest";
import { streamRoutedChatTurn } from "@/server/ai/chat";
import { CARE_RESPONSE } from "@/server/ai/distress";
import { selectModelForChat } from "@/server/ai/router";

async function* fakeGeminiStream(chunks: string[]) {
  for (const text of chunks) {
    yield { text };
  }
}

async function* fakeDeepSeekStream(chunks: string[]) {
  for (const content of chunks) {
    yield { choices: [{ delta: { content } }] };
  }
}

describe("smart chat routing", () => {
  it("routes simple questions to Gemini", () => {
    const decision = selectModelForChat("What is a CV summary?");
    expect(decision.complexity).toBe("easy");
    expect(decision.model).toBe("gemini-3.1-flash-lite");
    expect(decision.fallbackModel).toBeUndefined();
  });

  it("routes complex, long, or mixed-language questions to DeepSeek with Gemini fallback", () => {
    expect(selectModelForChat("Help me review my CV line by line.").model).toBe("deepseek-v4-pro");
    expect(selectModelForChat("Abeg help me arrange my NYSC work.").model).toBe("deepseek-v4-pro");
    const longPrompt = "A".repeat(360);
    const decision = selectModelForChat(longPrompt);
    expect(decision.complexity).toBe("complex");
    expect(decision.model).toBe("deepseek-v4-pro");
    expect(decision.fallbackModel).toBe("gemini-3.1-flash-lite");
  });

  it("calls only Gemini for easy questions", async () => {
    const generateContentStream = vi.fn(async () => fakeGeminiStream(["Short answer."]));
    const create = vi.fn();
    const collected: string[] = [];

    for await (const chunk of streamRoutedChatTurn("What is NYSC?", {
      gemini: { models: { generateContentStream } },
      deepseek: { chat: { completions: { create } } },
    })) {
      collected.push(chunk);
    }

    expect(collected.join("")).toBe("Short answer.");
    expect(generateContentStream).toHaveBeenCalledTimes(1);
    expect(create).not.toHaveBeenCalled();
  });

  it("calls DeepSeek for complex questions and falls back to Gemini if DeepSeek fails", async () => {
    const createOk = vi.fn(async () => fakeDeepSeekStream(["DeepSeek reply."]));
    const geminiUnused = vi.fn();
    const okOut: string[] = [];
    for await (const chunk of streamRoutedChatTurn(
      "Help me tailor a cover letter.",
      {
        gemini: { models: { generateContentStream: geminiUnused } },
        deepseek: { chat: { completions: { create: createOk } } },
      },
      { isPaidUser: true },
    )) {
      okOut.push(chunk);
    }
    expect(okOut.join("")).toBe("DeepSeek reply.");
    expect(geminiUnused).not.toHaveBeenCalled();

    const createFail = vi.fn(async () => {
      throw new Error("timeout");
    });
    const geminiFallback = vi.fn(async () => fakeGeminiStream(["Fallback reply."]));
    const fallbackOut: string[] = [];
    for await (const chunk of streamRoutedChatTurn(
      "Help me tailor a cover letter.",
      {
        gemini: { models: { generateContentStream: geminiFallback } },
        deepseek: { chat: { completions: { create: createFail } } },
      },
      { isPaidUser: true },
    )) {
      fallbackOut.push(chunk);
    }
    expect(fallbackOut.join("")).toBe("Fallback reply.");
    expect(createFail).toHaveBeenCalledTimes(1);
    expect(geminiFallback).toHaveBeenCalledTimes(1);
  });

  it("returns the fixed care response without calling either model on distress", async () => {
    const generateContentStream = vi.fn();
    const create = vi.fn();
    const out: string[] = [];

    for await (const chunk of streamRoutedChatTurn("I feel like I want to die", {
      gemini: { models: { generateContentStream } },
      deepseek: { chat: { completions: { create } } },
    })) {
      out.push(chunk);
    }

    expect(out.join("")).toBe(CARE_RESPONSE);
    expect(generateContentStream).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
  });
});
