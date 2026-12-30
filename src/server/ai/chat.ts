import { sanitizeAiOutput } from "@/lib/format-ai-text";
import { SYSTEM_PROMPT_VERSION } from "@/prompts/system";
import { buildCoachingSystemPrompt, wrapCoachingInput } from "@/prompts/wrap-input";
import {
  generateDeepSeekStream,
  generateDeepSeekText,
  type DeepSeekClientLike,
  type DeepSeekStreamClientLike,
} from "@/server/ai/deepseek";
import { CARE_RESPONSE, matchesDistressPhrase } from "@/server/ai/distress";
import {
  generateGeminiStream,
  generateGeminiText,
  type GeminiClientLike,
  type GeminiStreamClientLike,
} from "@/server/ai/gemini";
import { selectModelForChatAsync, selectModelForTask } from "@/server/ai/router";

export const CHAT_TASK_PROMPT =
  "TASK: Coach the graduate on their message inside <answers>. Reply in clean plain text only.";

export interface CoachingAnswer {
  careNeeded: boolean;
  reply: string;
  originalLine?: string;
  model: string;
  promptVersion: string;
}

export interface RawCoachingAnswer {
  careNeeded: boolean;
  reply: string;
  originalLine?: string;
  model: string;
}

export interface RoutedStreamClients {
  classifier?: GeminiClientLike;
  gemini?: GeminiStreamClientLike;
  deepseek?: DeepSeekStreamClientLike;
}

/**
 * Normalizes a coaching answer:
 * - If careNeeded is true, returns the fixed care message and leaves other fields empty.
 * - Otherwise strips asterisks and replaces em dashes on AI-written text only,
 *   never modifying the user's originalLine.
 */
export function normalizeCoachingAnswer(raw: RawCoachingAnswer): CoachingAnswer {
  if (raw.careNeeded) {
    return {
      careNeeded: true,
      reply: CARE_RESPONSE,
      model: "rule-11-fixed",
      promptVersion: SYSTEM_PROMPT_VERSION,
    };
  }

  return {
    careNeeded: false,
    reply: sanitizeAiOutput(raw.reply),
    originalLine: raw.originalLine,
    model: raw.model,
    promptVersion: SYSTEM_PROMPT_VERSION,
  };
}

function buildChatRequest(message: string, timeoutMs?: number) {
  const fallbackTimeout = selectModelForTask({ task: "guided-form" }).timeoutMs;
  return {
    systemInstruction: buildCoachingSystemPrompt(CHAT_TASK_PROMPT),
    prompt: wrapCoachingInput({ answers: message }),
    timeoutMs: timeoutMs ?? fallbackTimeout,
  };
}

export async function runChatTurn(
  message: string,
  client?: GeminiClientLike,
): Promise<CoachingAnswer> {
  if (matchesDistressPhrase(message)) {
    return normalizeCoachingAnswer({ careNeeded: true, reply: "", model: "rule-11-fixed" });
  }
  const result = await generateGeminiText(buildChatRequest(message), client);
  return normalizeCoachingAnswer({
    careNeeded: false,
    reply: result.text || "I could not generate a reply. Please try again.",
    model: result.model,
  });
}

export async function* streamChatTurn(
  message: string,
  client?: GeminiStreamClientLike,
): AsyncGenerator<string, void, unknown> {
  if (matchesDistressPhrase(message)) {
    yield sanitizeAiOutput(CARE_RESPONSE);
    return;
  }
  for await (const chunk of generateGeminiStream(buildChatRequest(message), client)) {
    const cleaned = sanitizeAiOutput(chunk);
    if (cleaned) yield cleaned;
  }
}

export async function runDeepSeekChatTurn(
  message: string,
  client?: DeepSeekClientLike,
): Promise<CoachingAnswer> {
  if (matchesDistressPhrase(message)) {
    return normalizeCoachingAnswer({ careNeeded: true, reply: "", model: "rule-11-fixed" });
  }
  const result = await generateDeepSeekText(buildChatRequest(message), client);
  return normalizeCoachingAnswer({
    careNeeded: false,
    reply: result.text || "I could not generate a reply. Please try again.",
    model: result.model,
  });
}

export async function* streamDeepSeekChatTurn(
  message: string,
  client?: DeepSeekStreamClientLike,
): AsyncGenerator<string, void, unknown> {
  if (matchesDistressPhrase(message)) {
    yield sanitizeAiOutput(CARE_RESPONSE);
    return;
  }
  for await (const chunk of generateDeepSeekStream(buildChatRequest(message), client)) {
    const cleaned = sanitizeAiOutput(chunk);
    if (cleaned) yield cleaned;
  }
}

async function* streamProvider(
  provider: "gemini" | "deepseek",
  request: ReturnType<typeof buildChatRequest>,
  clients?: RoutedStreamClients,
): AsyncGenerator<string, void, unknown> {
  const source =
    provider === "deepseek"
      ? generateDeepSeekStream(request, clients?.deepseek)
      : generateGeminiStream(request, clients?.gemini);
  for await (const chunk of source) {
    const cleaned = sanitizeAiOutput(chunk);
    if (cleaned) yield cleaned;
  }
}

export interface RoutedChatOptions {
  /** Only paid users (active, cancelled-not-ended, or in 2-day grace period) access DeepSeek. */
  isPaidUser?: boolean;
}

/**
 * Single routed chat entry point:
 * - Distress check runs first and calls no model.
 * - Free users always use Gemini (the weaker model).
 * - Paid users get smart routing: complex -> DeepSeek (Gemini fallback), easy -> Gemini.
 * Never yields or prints the model name.
 */
export async function* streamRoutedChatTurn(
  message: string,
  clients?: RoutedStreamClients,
  options?: RoutedChatOptions,
): AsyncGenerator<string, void, unknown> {
  if (matchesDistressPhrase(message)) {
    yield sanitizeAiOutput(CARE_RESPONSE);
    return;
  }

  if (!options?.isPaidUser) {
    yield* streamProvider("gemini", buildChatRequest(message), clients);
    return;
  }

  const decision = await selectModelForChatAsync(message, clients?.classifier);
  const request = buildChatRequest(message, decision.timeoutMs);
  if (decision.model === "gemini-3.1-flash-lite") {
    yield* streamProvider("gemini", request, clients);
    return;
  }

  let emittedAny = false;
  try {
    for await (const chunk of streamProvider("deepseek", request, clients)) {
      emittedAny = true;
      yield chunk;
    }
  } catch (error) {
    if (emittedAny) throw error;
    yield* streamProvider("gemini", buildChatRequest(message), clients);
  }
}
