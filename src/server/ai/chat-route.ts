import { NextResponse } from "next/server";
import { z } from "zod";
import { checkIpRateLimit } from "@/server/auth/auth";
import { getServerSession } from "@/server/auth/session";
import { getDb } from "@/server/data/db";

const chatRequestSchema = z.object({
  message: z.string().trim().min(1, "Enter a message.").max(4000, "Message is too long."),
});

interface ChatRouteHandlerOptions {
  providerLabel: string;
  keyEnvName: string;
  stream: (message: string) => AsyncGenerator<string, void, unknown>;
}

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

function createTextStream(
  first: IteratorResult<string, void>,
  iterator: AsyncGenerator<string, void, unknown>,
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        if (!first.done && first.value) {
          controller.enqueue(encoder.encode(first.value));
        }
        for await (const chunk of iterator) {
          controller.enqueue(encoder.encode(chunk));
        }
        controller.close();
      } catch {
        controller.close();
      }
    },
  });
}

export async function handleChatPost(
  request: Request,
  options: ChatRouteHandlerOptions,
): Promise<Response> {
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
    const iterator = options.stream(parsed.data.message);
    const first = await iterator.next();
    return new Response(createTextStream(first, iterator), {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json(
      {
        message: `Could not reach ${options.providerLabel} right now. Check ${options.keyEnvName} and try again.`,
      },
      { status: 502 },
    );
  }
}
