import {
  AI_REQUEST_TIMEOUT_MS,
  MAX_ADVERT_REQUIREMENTS_EASY,
  MIN_WORK_ENTRIES_EASY,
} from "@/server/ai/config";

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
