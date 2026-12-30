import { NextResponse } from "next/server";
import { streamDeepSeekChatTurn } from "@/server/ai/chat";
import { handleChatPost } from "@/server/ai/chat-route";
import { getServerSession } from "@/server/auth/session";
import { getDb } from "@/server/data/db";
import { getUserEntitlement } from "@/server/payments/entitlements";

export async function POST(request: Request): Promise<Response> {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ message: "Sign in required." }, { status: 401 });
  }
  const entitlement = await getUserEntitlement(getDb(), session.userId);
  if (!entitlement.isPaid) {
    return NextResponse.json(
      { message: "Upgrade your plan to unlock this feature." },
      { status: 403 },
    );
  }
  return handleChatPost(request, {
    providerLabel: "the coach",
    keyEnvName: "your AI settings",
    stream: (message) => streamDeepSeekChatTurn(message),
  });
}
