import { toNextJsHandler } from "better-auth/next-js";
import { NextResponse } from "next/server";
import { getAuth } from "@/server/auth/auth";
import {
  clearEmailLockout,
  getEmailLockout,
  LOCKOUT_MESSAGE,
  recordFailedAttempt,
} from "@/server/auth/lockout";
import { getDb } from "@/server/data/db";

const OTP_SEND_PATH = "/api/auth/email-otp/send-verification-otp";
const OTP_VERIFY_PATH = "/api/auth/sign-in/email-otp";

async function readEmailFromRequest(request: Request): Promise<string | null> {
  try {
    const body = (await request.clone().json()) as { email?: unknown };
    return typeof body.email === "string" ? body.email : null;
  } catch {
    return null;
  }
}

function lockedResponse(): NextResponse {
  return NextResponse.json({ message: LOCKOUT_MESSAGE, locked: true }, { status: 429 });
}

async function handleVerifyResult(email: string, response: Response): Promise<Response> {
  const prisma = getDb();
  if (response.ok) {
    await clearEmailLockout(prisma, email);
    return response;
  }
  const nextLock = await recordFailedAttempt(prisma, email);
  return nextLock.locked ? lockedResponse() : response;
}

async function handleOtpPost(request: Request, isVerify: boolean): Promise<Response> {
  const email = await readEmailFromRequest(request);
  if (email) {
    const lock = await getEmailLockout(getDb(), email);
    if (lock.locked) return lockedResponse();
  }

  const response = await toNextJsHandler(getAuth()).POST(request);
  if (isVerify && email) {
    return handleVerifyResult(email, response);
  }
  return response;
}

export async function GET(request: Request): Promise<Response> {
  return toNextJsHandler(getAuth()).GET(request);
}

export async function POST(request: Request): Promise<Response> {
  const pathname = new URL(request.url).pathname;
  const isOtpSend = pathname.endsWith(OTP_SEND_PATH);
  const isOtpVerify = pathname.endsWith(OTP_VERIFY_PATH);

  if (isOtpSend || isOtpVerify) {
    return handleOtpPost(request, isOtpVerify);
  }
  return toNextJsHandler(getAuth()).POST(request);
}
