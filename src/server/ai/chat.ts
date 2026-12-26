import { sanitizeAiOutput } from "@/lib/format-ai-text";
import { SYSTEM_PROMPT, SYSTEM_PROMPT_VERSION, wrapUserMessage } from "@/prompts/system";
import { CARE_RESPONSE, matchesDistressPhrase } from "@/server/ai/distress";
import {
  generateGeminiStream,
  generateGeminiText,
  type GeminiClientLike,
  type GeminiStreamClientLike,
} from "@/server/ai/gemini";
import { selectModelForTask } from "@/server/ai/router";

export interface ChatResponse {
  reply: string;
  model: string;
  promptVersion: string;
}

/**
 * Runs the distress check first, then calls Gemini with the versioned system prompt.
 * Never logs user messages or distress triggers.
 */
export async function runChatTurn(
  message: string,
  client?: GeminiClientLike,
): Promise<ChatResponse> {
  if (matchesDistressPhrase(message)) {
    return {
      reply: sanitizeAiOutput(CARE_RESPONSE),
      model: "rule-11-fixed",
      promptVersion: SYSTEM_PROMPT_VERSION,
    };
  }

  const decision = selectModelForTask({ task: "guided-form" });
  const result = await generateGeminiText(
    {
      systemInstruction: SYSTEM_PROMPT,
      prompt: wrapUserMessage(message),
      timeoutMs: decision.timeoutMs,
    },
    client,
  );

  const sanitized = sanitizeAiOutput(result.text);
  return {
    reply: sanitized || "I could not generate a reply. Please try again.",
    model: result.model,
    promptVersion: SYSTEM_PROMPT_VERSION,
  };
}

/**
 * Streams a chat reply after checking distress phrases first.
 * Never logs user messages or distress triggers.
 */
export async function* streamChatTurn(
  message: string,
  client?: GeminiStreamClientLike,
): AsyncGenerator<string, void, unknown> {
  if (matchesDistressPhrase(message)) {
    yield sanitizeAiOutput(CARE_RESPONSE);
    return;
  }

  const decision = selectModelForTask({ task: "guided-form" });
  const stream = generateGeminiStream(
    {
      systemInstruction: SYSTEM_PROMPT,
      prompt: wrapUserMessage(message),
      timeoutMs: decision.timeoutMs,
    },
    client,
  );

  for await (const chunk of stream) {
    const cleaned = sanitizeAiOutput(chunk);
    if (cleaned) yield cleaned;
  }
}
