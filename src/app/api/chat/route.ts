import { streamRoutedChatTurn } from "@/server/ai/chat";
import { handleChatPost } from "@/server/ai/chat-route";

export async function POST(request: Request): Promise<Response> {
  return handleChatPost(request, {
    providerLabel: "the coach",
    keyEnvName: "your AI settings",
    stream: (message) => streamRoutedChatTurn(message),
  });
}
