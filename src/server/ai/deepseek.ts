import OpenAI from "openai";
import {
  AI_PRIMARY_FALLBACK_MS,
  DEEPSEEK_DEFAULT_BASE_URL,
  DEEPSEEK_DEFAULT_MODEL,
  DEEPSEEK_TEMPERATURE,
} from "@/server/ai/config";

interface DeepSeekCompletionParams {
  model: string;
  messages: Array<{ role: "system" | "user"; content: string }>;
  temperature: number;
  thinking: { type: "disabled" };
  stream?: boolean;
}

interface DeepSeekCompletionOptions {
  signal?: AbortSignal;
}

export interface DeepSeekClientLike {
  chat: {
    completions: {
      create(
        params: DeepSeekCompletionParams & { stream?: false },
        options?: DeepSeekCompletionOptions,
      ): Promise<{ choices: Array<{ message?: { content?: string | null } }> }>;
    };
  };
}

export interface DeepSeekStreamClientLike {
  chat: {
    completions: {
      create(
        params: DeepSeekCompletionParams & { stream: true },
        options?: DeepSeekCompletionOptions,
      ): Promise<AsyncIterable<{ choices: Array<{ delta?: { content?: string | null } }> }>>;
    };
  };
}

export interface DeepSeekTextRequest {
  systemInstruction: string;
  prompt: string;
  timeoutMs?: number;
}

export interface DeepSeekTextResponse {
  text: string;
  model: string;
}

export function getDeepSeekModelName(): string {
  return process.env.DEEPSEEK_MODEL?.trim() || DEEPSEEK_DEFAULT_MODEL;
}

export function getDeepSeekBaseUrl(): string {
  return process.env.DEEPSEEK_BASE_URL?.trim() || DEEPSEEK_DEFAULT_BASE_URL;
}

export function createDeepSeekClient(
  apiKey = process.env.DEEPSEEK_API_KEY,
  baseURL = getDeepSeekBaseUrl(),
): OpenAI {
  if (!apiKey) {
    throw new Error("DeepSeek API key is not configured.");
  }
  return new OpenAI({ apiKey, baseURL });
}

function buildMessages(request: DeepSeekTextRequest): DeepSeekCompletionParams["messages"] {
  return [
    { role: "system", content: request.systemInstruction },
    { role: "user", content: request.prompt },
  ];
}

/**
 * Calls DeepSeek via the OpenAI SDK on the server with thinking mode turned off
 * to avoid paying for hidden reasoning output. Pass a fake client in tests.
 */
export async function generateDeepSeekText(
  request: DeepSeekTextRequest,
  client?: DeepSeekClientLike,
): Promise<DeepSeekTextResponse> {
  const model = getDeepSeekModelName();
  const activeClient = (client ?? createDeepSeekClient()) as DeepSeekClientLike;
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    request.timeoutMs ?? AI_PRIMARY_FALLBACK_MS,
  );

  try {
    const response = await activeClient.chat.completions.create(
      {
        model,
        messages: buildMessages(request),
        temperature: DEEPSEEK_TEMPERATURE,
        thinking: { type: "disabled" },
        stream: false,
      },
      { signal: controller.signal },
    );
    const text = response.choices[0]?.message?.content ?? "";
    return { text, model };
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Streams DeepSeek text chunks on the server with thinking mode turned off.
 * Pass a fake client in tests so no live AI call is ever made.
 */
export async function* generateDeepSeekStream(
  request: DeepSeekTextRequest,
  client?: DeepSeekStreamClientLike,
): AsyncGenerator<string, void, unknown> {
  const model = getDeepSeekModelName();
  const activeClient = (client ?? createDeepSeekClient()) as DeepSeekStreamClientLike;
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    request.timeoutMs ?? AI_PRIMARY_FALLBACK_MS,
  );

  try {
    const stream = await activeClient.chat.completions.create(
      {
        model,
        messages: buildMessages(request),
        temperature: DEEPSEEK_TEMPERATURE,
        thinking: { type: "disabled" },
        stream: true,
      },
      { signal: controller.signal },
    );
    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) yield content;
    }
  } finally {
    clearTimeout(timeoutId);
  }
}
