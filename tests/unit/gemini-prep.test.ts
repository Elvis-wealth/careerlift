import { describe, expect, it, vi } from "vitest";
import { createGeminiClient, generateGeminiText, getGeminiModelName } from "@/server/ai/gemini";
import { selectModelForTask } from "@/server/ai/router";

describe("Gemini SDK setup", () => {
  it("uses GEMINI_MODEL when set and defaults to gemini-3.1-flash-lite", () => {
    const previous = process.env.GEMINI_MODEL;
    delete process.env.GEMINI_MODEL;
    expect(getGeminiModelName()).toBe("gemini-3.1-flash-lite");

    process.env.GEMINI_MODEL = "gemini-3.1-flash-lite";
    expect(getGeminiModelName()).toBe("gemini-3.1-flash-lite");

    if (previous !== undefined) process.env.GEMINI_MODEL = previous;
    else delete process.env.GEMINI_MODEL;
  });

  it("throws a safe error when GEMINI_API_KEY is missing", () => {
    expect(() => createGeminiClient("")).toThrow("Gemini API key is not configured.");
  });

  it("calls the injected fake client without making any live API call", async () => {
    const generateContent = vi.fn(async () => ({ text: "Sample response" }));
    const result = await generateGeminiText(
      {
        systemInstruction: "You are a CV coach.",
        prompt: "Review this fictional CV line.",
      },
      { models: { generateContent } },
    );

    expect(result.text).toBe("Sample response");
    expect(result.model).toBe("gemini-3.1-flash-lite");
    expect(generateContent).toHaveBeenCalledTimes(1);
    expect(generateContent).toHaveBeenCalledWith(
      expect.objectContaining({
        config: expect.objectContaining({ temperature: 0.3 }),
      }),
    );
  });
});

describe("AI router", () => {
  it("always routes guided-form tasks to Gemini", () => {
    expect(selectModelForTask({ task: "guided-form" }).model).toBe("gemini-3.1-flash-lite");
  });

  it("routes easy reviews to Gemini and hard requests to DeepSeek", () => {
    expect(selectModelForTask({ task: "cv-review", workEntriesCount: 2 }).model).toBe(
      "gemini-3.1-flash-lite",
    );
    expect(selectModelForTask({ task: "cv-review", workEntriesCount: 1 }).model).toBe(
      "deepseek-v4-pro",
    );
    expect(
      selectModelForTask({ task: "cv-review", workEntriesCount: 3, hasMixedLanguage: true }).model,
    ).toBe("deepseek-v4-pro");
    expect(
      selectModelForTask({ task: "cover-letter", workEntriesCount: 2, advertRequirementsCount: 6 })
        .model,
    ).toBe("deepseek-v4-pro");
  });
});
