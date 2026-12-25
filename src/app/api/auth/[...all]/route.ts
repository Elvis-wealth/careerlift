import { NextResponse } from "next/server";
import {
  checkIpRateLimit,
  requestLoginCode,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  verifyLoginCode,
} from "@/server/auth/auth";
import { sendOtpSchema, verifyOtpSchema } from "@/server/auth/schemas";
import { getDb } from "@/server/data/db";

const OTP_SEND_PATH = "/api/auth/email-otp/send-verification-otp";
const OTP_VERIFY_PATH = "/api/auth/sign-in/email-otp";
const SIGN_OUT_PATH = "/api/auth/sign-out";
const SESSION_PATH = "/api/auth/session";

function readClientIp(request: Request): string {
  const header = request.headers.get("x-vercel-forwarded-for");
  const first = header?.split(",")[0]?.trim();
  return first || "local";
}

function readCookie(request: Request, name: string): string | null {
  const raw = request.headers.get("cookie") ?? "";
  for (const part of raw.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=") || null;
  }
  return null;
}

async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function attachSessionCookie(response: NextResponse, token: string): NextResponse {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return response;
}

export async function GET(request: Request): Promise<NextResponse> {
  if (!new URL(request.url).pathname.endsWith(SESSION_PATH)) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }
  const prisma = getDb();
  const allowed = await checkIpRateLimit(prisma, readClientIp(request));
  if (!allowed) {
    return NextResponse.json({ message: "Too many requests. Try again shortly." }, { status: 429 });
  }
  const token = readCookie(request, SESSION_COOKIE_NAME);
  if (!token) return NextResponse.json({ authenticated: false }, { status: 200 });

  const session = await prisma.session.findUnique({ where: { token } });
  const authenticated = Boolean(session && session.expiresAt > new Date());
  return NextResponse.json({ authenticated }, { status: 200 });
}

async function handleSendOtp(request: Request): Promise<NextResponse> {
  const parsed = sendOtpSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Enter a valid email address.";
    return NextResponse.json({ message }, { status: 400 });
  }
  try {
    const result = await requestLoginCode(
      { email: parsed.data.email, ipAddress: readClientIp(request) },
      { prisma: getDb() },
    );
    return NextResponse.json(
      result.ok ? { ok: true } : { message: result.message, locked: result.locked },
      { status: result.status },
    );
  } catch {
    return NextResponse.json({ message: "Could not send your login code." }, { status: 500 });
  }
}

async function handleVerifyOtp(request: Request): Promise<NextResponse> {
  const parsed = verifyOtpSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Enter your email and 6-digit code.";
    return NextResponse.json({ message }, { status: 400 });
  }
  const result = await verifyLoginCode(
    {
      email: parsed.data.email,
      code: parsed.data.otp,
      ipAddress: readClientIp(request),
      userAgent: request.headers.get("user-agent") ?? undefined,
    },
    { prisma: getDb() },
  );
  if (!result.ok || !result.sessionToken) {
    return NextResponse.json(
      { message: result.message, locked: result.locked },
      { status: result.status },
    );
  }
  return attachSessionCookie(NextResponse.json({ ok: true }, { status: 200 }), result.sessionToken);
}

async function handleSignOut(request: Request): Promise<NextResponse> {
  const prisma = getDb();
  const allowed = await checkIpRateLimit(prisma, readClientIp(request));
  if (!allowed) {
    return NextResponse.json({ message: "Too many requests. Try again shortly." }, { status: 429 });
  }
  const token = readCookie(request, SESSION_COOKIE_NAME);
  if (token) {
    await prisma.session.deleteMany({ where: { token } });
  }
  const response = NextResponse.json({ ok: true }, { status: 200 });
  response.cookies.set(SESSION_COOKIE_NAME, "", { path: "/", maxAge: 0 });
  return response;
}

export async function POST(request: Request): Promise<NextResponse> {
  const pathname = new URL(request.url).pathname;
  if (pathname.endsWith(OTP_SEND_PATH)) return handleSendOtp(request);
  if (pathname.endsWith(OTP_VERIFY_PATH)) return handleVerifyOtp(request);
  if (pathname.endsWith(SIGN_OUT_PATH)) return handleSignOut(request);
  return NextResponse.json({ message: "Not found" }, { status: 404 });
}
