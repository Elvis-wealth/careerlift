import { GoogleGenAI } from "@google/genai";
import {
  AI_PRIMARY_FALLBACK_MS,
  GEMINI_DEFAULT_MODEL,
  GEMINI_TEMPERATURE,
} from "@/server/ai/config";

export interface GeminiClientLike {
  models: {
    generateContent(params: {
      model: string;
      contents: string;
      config?: {
        systemInstruction?: string;
        temperature?: number;
        abortSignal?: AbortSignal;
      };
    }): Promise<{ text?: string }>;
  };
}

export interface GeminiStreamClientLike {
  models: {
    generateContentStream(params: {
      model: string;
      contents: string;
      config?: {
        systemInstruction?: string;
        temperature?: number;
        abortSignal?: AbortSignal;
      };
    }): Promise<AsyncIterable<{ text?: string }>>;
  };
}

export interface GeminiTextRequest {
  systemInstruction: string;
  prompt: string;
  timeoutMs?: number;
  model?: string;
  temperature?: number;
}

export interface GeminiTextResponse {
  text: string;
  model: string;
}

export function getGeminiModelName(): string {
  return process.env.GEMINI_MODEL?.trim() || GEMINI_DEFAULT_MODEL;
}

export function createGeminiClient(apiKey = process.env.GEMINI_API_KEY): GoogleGenAI {
  if (!apiKey) {
    throw new Error("Gemini API key is not configured.");
  }
  return new GoogleGenAI({ apiKey });
}

/**
 * Calls Gemini on the server with an abort timeout.
 * Pass a fake client in tests so no live AI call is ever made.
 */
export async function generateGeminiText(
  request: GeminiTextRequest,
  client?: GeminiClientLike,
): Promise<GeminiTextResponse> {
  const model = request.model ?? getGeminiModelName();
  const activeClient = client ?? createGeminiClient();
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    request.timeoutMs ?? AI_PRIMARY_FALLBACK_MS,
  );

  try {
    const response = await activeClient.models.generateContent({
      model,
      contents: request.prompt,
      config: {
        systemInstruction: request.systemInstruction,
        temperature: request.temperature ?? GEMINI_TEMPERATURE,
        abortSignal: controller.signal,
      },
    });
    return { text: response.text ?? "", model };
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Streams Gemini text chunks on the server with an abort timeout.
 * Pass a fake client in tests so no live AI call is ever made.
 */
export async function* generateGeminiStream(
  request: GeminiTextRequest,
  client?: GeminiStreamClientLike,
): AsyncGenerator<string, void, unknown> {
  const model = getGeminiModelName();
  const activeClient = client ?? createGeminiClient();
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    request.timeoutMs ?? AI_PRIMARY_FALLBACK_MS,
  );

  try {
    const stream = await activeClient.models.generateContentStream({
      model,
      contents: request.prompt,
      config: {
        systemInstruction: request.systemInstruction,
        temperature: GEMINI_TEMPERATURE,
        abortSignal: controller.signal,
      },
    });
    for await (const chunk of stream) {
      if (chunk.text) yield chunk.text;
    }
  } finally {
    clearTimeout(timeoutId);
  }
}
