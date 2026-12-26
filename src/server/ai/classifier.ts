import { z } from "zod";
import { CLASSIFIER_SYSTEM_PROMPT } from "@/prompts/classifier";
import { wrapLabeledBlock } from "@/prompts/wrap-input";
import {
  CLASSIFIER_TIMEOUT_MS,
  COMPLEX_MESSAGE_MIN_CHARS,
  GEMINI_CLASSIFIER_DEFAULT_MODEL,
} from "@/server/ai/config";
import { generateGeminiText, type GeminiClientLike } from "@/server/ai/gemini";

export type QuestionComplexity = "easy" | "complex";
export type ClassificationSource = "gemini-classifier" | "code-fallback";

export interface ClassificationResult {
  complexity: QuestionComplexity;
  source: ClassificationSource;
  reason: string;
}

const classificationSchema = z.object({
  complexity: z.enum(["easy", "complex"]),
});

const COMPLEX_TASK_RE =
  /\b(review my cv|rewrite|tailor|cover letter|job advert|job description|match.*advert|career gap|no experience|build my cv|from scratch)\b/i;

const MIXED_LANGUAGE_RE = /\b(abeg|dey|wetin|wahala|una|shebi|abi|no get|e don|make i)\b/i;

export function getClassifierModelName(): string {
  return process.env.GEMINI_CLASSIFIER_MODEL?.trim() || GEMINI_CLASSIFIER_DEFAULT_MODEL;
}

/**
 * Deterministic fallback classifier used if Gemini classification fails or times out.
 */
export function classifyChatComplexity(message: string): {
  complexity: QuestionComplexity;
  reason: string;
} {
  const trimmed = message.trim();
  if (trimmed.length >= COMPLEX_MESSAGE_MIN_CHARS) {
    return { complexity: "complex", reason: "long or detailed request" };
  }
  if (COMPLEX_TASK_RE.test(trimmed)) {
    return { complexity: "complex", reason: "complex coaching request" };
  }
  if (MIXED_LANGUAGE_RE.test(trimmed)) {
    return { complexity: "complex", reason: "mixed-language request" };
  }
  return { complexity: "easy", reason: "short or simple request" };
}

/**
 * Parses strict JSON {"complexity":"easy"|"complex"} returned by the classifier.
 */
export function parseClassificationOutput(rawText: string): QuestionComplexity | null {
  const stripped = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  try {
    const parsed = classificationSchema.safeParse(JSON.parse(stripped));
    return parsed.success ? parsed.data.complexity : null;
  } catch {
    return null;
  }
}

/**
 * Classifies a chat message using Gemini 3.1 Flash-Lite at temperature 0.
 * Falls back cleanly to deterministic code rules if the call fails, times out, or returns invalid JSON.
 * Never logs the user's message.
 */
export async function classifyMessageWithGemini(
  message: string,
  client?: GeminiClientLike,
): Promise<ClassificationResult> {
  try {
    const response = await generateGeminiText(
      {
        systemInstruction: CLASSIFIER_SYSTEM_PROMPT,
        prompt: wrapLabeledBlock("answers", message),
        model: getClassifierModelName(),
        temperature: 0,
        timeoutMs: CLASSIFIER_TIMEOUT_MS,
      },
      client,
    );
    const parsed = parseClassificationOutput(response.text);
    if (parsed) {
      return {
        complexity: parsed,
        source: "gemini-classifier",
        reason: "classified by Gemini",
      };
    }
  } catch {
    // Fall through to deterministic code rules so chat never fails on classification.
  }
  const fallback = classifyChatComplexity(message);
  return {
    complexity: fallback.complexity,
    source: "code-fallback",
    reason: fallback.reason,
  };
}
