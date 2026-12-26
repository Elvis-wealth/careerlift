import { describe, expect, it, vi } from "vitest";
import { sanitizeAiOutput } from "@/lib/format-ai-text";
import { SYSTEM_PROMPT } from "@/prompts/system";
import { CHAT_TASK_PROMPT, runDeepSeekChatTurn, streamDeepSeekChatTurn } from "@/server/ai/chat";
import {
  createDeepSeekClient,
  generateDeepSeekStream,
  generateDeepSeekText,
  getDeepSeekBaseUrl,
  getDeepSeekModelName,
} from "@/server/ai/deepseek";
import { CARE_RESPONSE } from "@/server/ai/distress";

async function* fakeDeepSeekStream(chunks: string[]) {
  for (const content of chunks) {
    yield { choices: [{ delta: { content } }] };
  }
}

describe("DeepSeek SDK setup", () => {
  it("defaults to deepseek-v4-pro and official base URL", () => {
    const previousModel = process.env.DEEPSEEK_MODEL;
    const previousUrl = process.env.DEEPSEEK_BASE_URL;
    delete process.env.DEEPSEEK_MODEL;
    delete process.env.DEEPSEEK_BASE_URL;

    expect(getDeepSeekModelName()).toBe("deepseek-v4-pro");
    expect(getDeepSeekBaseUrl()).toBe("https://api.deepseek.com");

    if (previousModel !== undefined) process.env.DEEPSEEK_MODEL = previousModel;
    if (previousUrl !== undefined) process.env.DEEPSEEK_BASE_URL = previousUrl;
  });

  it("throws a safe error when DEEPSEEK_API_KEY is missing", () => {
    expect(() => createDeepSeekClient("")).toThrow("DeepSeek API key is not configured.");
  });

  it("calls the fake client with thinking disabled and temperature 0.3", async () => {
    const create = vi.fn(async () => ({
      choices: [{ message: { content: "Sample DeepSeek reply" } }],
    }));

    const result = await generateDeepSeekText(
      { systemInstruction: "Coach prompt", prompt: "<answers>Hello</answers>" },
      { chat: { completions: { create } } },
    );

    expect(result.text).toBe("Sample DeepSeek reply");
    expect(result.model).toBe("deepseek-v4-pro");
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        temperature: 0.3,
        thinking: { type: "disabled" },
        stream: false,
      }),
      expect.any(Object),
    );
  });

  it("streams chunks with thinking disabled", async () => {
    const create = vi.fn(async () => fakeDeepSeekStream(["First ", "chunk."]));
    const collected: string[] = [];

    for await (const chunk of generateDeepSeekStream(
      { systemInstruction: "Coach prompt", prompt: "<answers>Hello</answers>" },
      { chat: { completions: { create } } },
    )) {
      collected.push(chunk);
    }

    expect(collected.join("")).toBe("First chunk.");
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        thinking: { type: "disabled" },
        stream: true,
      }),
      expect.any(Object),
    );
  });
});

describe("DeepSeek chat turns", () => {
  it("returns careNeeded true without calling DeepSeek on distress phrases", async () => {
    const create = vi.fn();
    const result = await runDeepSeekChatTurn("I feel like I want to die", {
      chat: { completions: { create } },
    });

    expect(result.careNeeded).toBe(true);
    expect(result.reply).toBe(CARE_RESPONSE);
    expect(create).not.toHaveBeenCalled();
  });

  it("streams sanitized output with SYSTEM_PROMPT first and <answers> wrapper", async () => {
    const create = vi.fn(async () => fakeDeepSeekStream(["**Clear** CV point — add real dates."]));
    const collected: string[] = [];

    for await (const chunk of streamDeepSeekChatTurn("Review my NYSC bullet.", {
      chat: { completions: { create } },
    })) {
      collected.push(chunk);
    }

    expect(collected.join("")).toBe("Clear CV point, add real dates.");
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        messages: [
          { role: "system", content: `${SYSTEM_PROMPT}\n\n${CHAT_TASK_PROMPT}` },
          { role: "user", content: "<answers>\nReview my NYSC bullet.\n</answers>" },
        ],
      }),
      expect.any(Object),
    );
    expect(sanitizeAiOutput(CARE_RESPONSE)).toBeTruthy();
  });
});
