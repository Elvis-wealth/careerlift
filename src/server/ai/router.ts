import {
  classifyChatComplexity,
  classifyMessageWithGemini,
  type ClassificationSource,
  type QuestionComplexity,
} from "@/server/ai/classifier";
import {
  AI_PRIMARY_FALLBACK_MS,
  AI_REQUEST_TIMEOUT_MS,
  MAX_ADVERT_REQUIREMENTS_EASY,
  MIN_WORK_ENTRIES_EASY,
} from "@/server/ai/config";
import type { GeminiClientLike } from "@/server/ai/gemini";

export type { ClassificationSource, QuestionComplexity };
export { classifyChatComplexity };

export type AiTaskType = "guided-form" | "cv-review" | "cover-letter";
export type AiProviderModel = "gemini-3.1-flash-lite" | "deepseek-v4-pro";

export interface RoutingInput {
  task: AiTaskType;
  workEntriesCount?: number;
  hasMixedLanguage?: boolean;
  advertRequirementsCount?: number;
}

export interface RoutingDecision {
  model: AiProviderModel;
  reason: string;
  timeoutMs: number;
}

export interface ChatRoutingDecision extends RoutingDecision {
  complexity: QuestionComplexity;
  source?: ClassificationSource;
  fallbackModel?: AiProviderModel;
}

function decisionForComplexity(
  complexity: QuestionComplexity,
  reason: string,
  source: ClassificationSource,
): ChatRoutingDecision {
  if (complexity === "complex") {
    return {
      complexity: "complex",
      model: "deepseek-v4-pro",
      fallbackModel: "gemini-3.1-flash-lite",
      reason,
      source,
      timeoutMs: AI_PRIMARY_FALLBACK_MS,
    };
  }
  return {
    complexity: "easy",
    model: "gemini-3.1-flash-lite",
    reason,
    source,
    timeoutMs: AI_REQUEST_TIMEOUT_MS,
  };
}

/**
 * Deterministic rule-based chat router (fallback & unit-testable helper).
 */
export function selectModelForChat(message: string): ChatRoutingDecision {
  const { complexity, reason } = classifyChatComplexity(message);
  return decisionForComplexity(complexity, reason, "code-fallback");
}

/**
 * AI-assisted chat router: uses Gemini 3.1 Flash-Lite to classify every message,
 * falling back to deterministic code rules if classification fails or times out.
 */
export async function selectModelForChatAsync(
  message: string,
  classifierClient?: GeminiClientLike,
): Promise<ChatRoutingDecision> {
  const result = await classifyMessageWithGemini(message, classifierClient);
  return decisionForComplexity(result.complexity, result.reason, result.source);
}

/**
 * Deterministic task router following PRD 4.2.
 * Callers name the task, never the model.
 */
export function selectModelForTask(input: RoutingInput): RoutingDecision {
  if (input.task === "guided-form") {
    return {
      model: "gemini-3.1-flash-lite",
      reason: "guided-form always uses Gemini",
      timeoutMs: AI_REQUEST_TIMEOUT_MS,
    };
  }

  const thinExperience = (input.workEntriesCount ?? 0) < MIN_WORK_ENTRIES_EASY;
  const manyRequirements = (input.advertRequirementsCount ?? 0) > MAX_ADVERT_REQUIREMENTS_EASY;

  if (thinExperience || input.hasMixedLanguage || manyRequirements) {
    return {
      model: "deepseek-v4-pro",
      reason: "hard request routed to DeepSeek with Gemini fallback",
      timeoutMs: AI_REQUEST_TIMEOUT_MS,
    };
  }

  return {
    model: "gemini-3.1-flash-lite",
    reason: "easy request routed to Gemini",
    timeoutMs: AI_REQUEST_TIMEOUT_MS,
  };
}
