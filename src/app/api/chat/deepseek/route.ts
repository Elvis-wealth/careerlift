import { streamDeepSeekChatTurn } from "@/server/ai/chat";
import { handleChatPost } from "@/server/ai/chat-route";

export async function POST(request: Request): Promise<Response> {
  return handleChatPost(request, {
    providerLabel: "DeepSeek",
    keyEnvName: "DEEPSEEK_API_KEY",
    stream: (message) => streamDeepSeekChatTurn(message),
  });
}
