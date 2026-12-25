import { NextResponse } from "next/server";
import { z } from "zod";
import { runChatTurn } from "@/server/ai/chat";
import { checkIpRateLimit } from "@/server/auth/auth";
import { getServerSession } from "@/server/auth/session";
import { getDb } from "@/server/data/db";

const chatRequestSchema = z.object({
  message: z.string().trim().min(1, "Enter a message.").max(4000, "Message is too long."),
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

export async function POST(request: Request): Promise<NextResponse> {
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
    const response = await runChatTurn(parsed.data.message);
    return NextResponse.json(response, { status: 200 });
  } catch {
    return NextResponse.json(
      { message: "Could not reach Gemini right now. Check GEMINI_API_KEY and try again." },
      { status: 502 },
    );
  }
}
