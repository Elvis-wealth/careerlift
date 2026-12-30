import { NextResponse } from "next/server";
import { z } from "zod";
import { streamRoutedChatTurn } from "@/server/ai/chat";
import { CARE_RESPONSE, matchesDistressPhrase } from "@/server/ai/distress";
import { checkIpRateLimit } from "@/server/auth/auth";
import { getServerSession } from "@/server/auth/session";
import { appendChatMessage, createChat, getUserChat } from "@/server/data/chats";
import { getDb } from "@/server/data/db";
import { getUserEntitlement } from "@/server/payments/entitlements";

const chatRequestSchema = z.object({
  message: z.string().trim().min(1, "Enter a message.").max(4000, "Message is too long."),
  chatId: z.string().trim().min(1).max(120).optional(),
});

function readClientIp(request: Request): string {
  const header = request.headers.get("x-vercel-forwarded-for");
  return header?.split(",")[0]?.trim() || "local";
}

function hasValidOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const expected = process.env.APP_URL ?? new URL(request.url).origin;
  try {
    return new URL(origin).origin === new URL(expected).origin;
  } catch {
    return false;
  }
}

async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function createPersistedTextStream(input: {
  first: IteratorResult<string, void>;
  iterator: AsyncGenerator<string, void, unknown>;
  onComplete: (fullReply: string) => Promise<void>;
}): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      let fullReply = "";
      try {
        if (!input.first.done && input.first.value) {
          fullReply += input.first.value;
          controller.enqueue(encoder.encode(input.first.value));
        }
        for await (const chunk of input.iterator) {
          fullReply += chunk;
          controller.enqueue(encoder.encode(chunk));
        }
        if (fullReply.trim()) await input.onComplete(fullReply);
        controller.close();
      } catch {
        controller.close();
      }
    },
  });
}

async function resolveTargetChat(userId: string, chatId: string | undefined, message: string) {
  const prisma = getDb();
  if (!chatId) return createChat(prisma, userId, message);
  return getUserChat(prisma, userId, chatId);
}

const STREAM_HEADERS = {
  "Content-Type": "text/plain; charset=utf-8",
  "Cache-Control": "no-cache, no-transform",
  "X-Content-Type-Options": "nosniff",
};

async function handlePersistedChat(
  userId: string,
  message: string,
  chatId: string | undefined,
): Promise<Response> {
  if (matchesDistressPhrase(message)) {
    return new Response(CARE_RESPONSE, { status: 200, headers: STREAM_HEADERS });
  }
  const chat = await resolveTargetChat(userId, chatId, message);
  if (!chat) return NextResponse.json({ message: "Not found" }, { status: 404 });
  const prisma = getDb();
  const entitlement = await getUserEntitlement(prisma, userId);
  await appendChatMessage(prisma, { chatId: chat.id, role: "user", content: message });
  const iterator = streamRoutedChatTurn(message, undefined, { isPaidUser: entitlement.isPaid });
  const first = await iterator.next();
  const stream = createPersistedTextStream({
    first,
    iterator,
    onComplete: async (reply) => {
      await appendChatMessage(prisma, { chatId: chat.id, role: "assistant", content: reply });
    },
  });
  return new Response(stream, {
    status: 200,
    headers: { ...STREAM_HEADERS, "X-Chat-Id": chat.id },
  });
}

export async function POST(request: Request): Promise<Response> {
  if (!hasValidOrigin(request)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ message: "Sign in required." }, { status: 401 });
  }
  if (!(await checkIpRateLimit(getDb(), readClientIp(request)))) {
    return NextResponse.json({ message: "Too many requests. Try again shortly." }, { status: 429 });
  }
  const parsed = chatRequestSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Enter a valid message.";
    return NextResponse.json({ message }, { status: 400 });
  }
  try {
    return await handlePersistedChat(session.userId, parsed.data.message, parsed.data.chatId);
  } catch {
    return NextResponse.json(
      { message: "Could not reach the coach right now. Check your AI settings and try again." },
      { status: 502 },
    );
  }
}
