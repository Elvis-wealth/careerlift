import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import type { MailTransport } from "nodemailer";
import type { PrismaClient } from "@/generated/prisma";
import { normalizeEmail } from "@/lib/email-check";
import { generateLoginCode } from "@/server/auth/otp";
import {
  clearEmailLockout,
  getEmailLockout,
  LOCKOUT_MESSAGE,
  OTP_EXPIRES_SECONDS,
  RATE_LIMIT_MAX_REQUESTS,
  RATE_LIMIT_WINDOW_SECONDS,
  recordFailedAttempt,
} from "@/server/auth/lockout";
import { sendLoginCodeEmail } from "@/server/email/mailer";

export const SESSION_COOKIE_NAME = "careerlift_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export interface AuthDeps {
  prisma: PrismaClient;
  transport?: MailTransport;
  now?: Date;
}

export interface AuthResult {
  ok: boolean;
  status: number;
  message?: string;
  locked?: boolean;
  sessionToken?: string;
}

export function hashOtpCode(code: string): string {
  return createHash("sha256").update(code).digest("hex");
}

/**
 * Hashes visitor IP addresses with HMAC-SHA256 so raw IPs are never stored.
 */
export function hashIpAddress(ipAddress: string, secret = process.env.IP_HASH_SECRET): string {
  if (!secret) {
    throw new Error("IP hash secret is not configured.");
  }
  return createHmac("sha256", secret).update(ipAddress).digest("hex");
}

function hashesMatch(expectedHex: string, actualHex: string): boolean {
  const expected = Buffer.from(expectedHex, "hex");
  const actual = Buffer.from(actualHex, "hex");
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(expected, actual);
}

export function createSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

export async function checkIpRateLimit(
  prisma: PrismaClient,
  ipAddress: string,
  now = new Date(),
): Promise<boolean> {
  const key = `auth:${hashIpAddress(ipAddress)}`;
  const nowMs = BigInt(now.getTime());
  const windowMs = BigInt(RATE_LIMIT_WINDOW_SECONDS * 1000);
  const existing = await prisma.rateLimit.findUnique({ where: { key } });

  if (!existing || nowMs - existing.lastRequest >= windowMs) {
    await prisma.rateLimit.upsert({
      where: { key },
      create: { id: randomUUID(), key, count: 1, lastRequest: nowMs },
      update: { count: 1, lastRequest: nowMs },
    });
    return true;
  }

  if (existing.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }

  await prisma.rateLimit.update({
    where: { key },
    data: { count: existing.count + 1 },
  });
  return true;
}

export async function requestLoginCode(
  input: { email: string; ipAddress: string },
  deps: AuthDeps,
): Promise<AuthResult> {
  const now = deps.now ?? new Date();
  const email = normalizeEmail(input.email);

  const allowed = await checkIpRateLimit(deps.prisma, input.ipAddress, now);
  if (!allowed) {
    return { ok: false, status: 429, message: "Too many requests. Try again shortly." };
  }

  const lock = await getEmailLockout(deps.prisma, email, now);
  if (lock.locked) {
    return { ok: false, status: 429, locked: true, message: LOCKOUT_MESSAGE };
  }

  const code = generateLoginCode();
  const expiresAt = new Date(now.getTime() + OTP_EXPIRES_SECONDS * 1000);

  // Cancel any earlier code for this email so only the newest code works.
  await deps.prisma.verification.deleteMany({ where: { identifier: email } });
  await deps.prisma.verification.create({
    data: { id: randomUUID(), identifier: email, value: hashOtpCode(code), expiresAt },
  });

  await sendLoginCodeEmail({ to: email, code }, deps.transport);
  return { ok: true, status: 200 };
}

async function createSessionForEmail(
  prisma: PrismaClient,
  meta: { email: string; ipAddress: string; userAgent?: string; now: Date },
): Promise<string> {
  let user = await prisma.user.findUnique({ where: { email: meta.email } });
  if (!user) {
    user = await prisma.user.create({
      data: {
        id: randomUUID(),
        name: meta.email.split("@")[0] ?? "Graduate",
        email: meta.email,
        emailVerified: true,
      },
    });
  } else if (!user.emailVerified) {
    await prisma.user.update({ where: { id: user.id }, data: { emailVerified: true } });
  }

  const token = createSessionToken();
  const expiresAt = new Date(meta.now.getTime() + SESSION_MAX_AGE_SECONDS * 1000);
  await prisma.session.create({
    data: {
      id: randomUUID(),
      token,
      userId: user.id,
      expiresAt,
      ipAddress: hashIpAddress(meta.ipAddress),
      userAgent: meta.userAgent ?? null,
    },
  });
  return token;
}

export async function verifyLoginCode(
  input: { email: string; code: string; ipAddress: string; userAgent?: string },
  deps: AuthDeps,
): Promise<AuthResult> {
  const now = deps.now ?? new Date();
  const email = normalizeEmail(input.email);

  const allowed = await checkIpRateLimit(deps.prisma, input.ipAddress, now);
  if (!allowed) {
    return { ok: false, status: 429, message: "Too many requests. Try again shortly." };
  }

  const lock = await getEmailLockout(deps.prisma, email, now);
  if (lock.locked) {
    return { ok: false, status: 429, locked: true, message: LOCKOUT_MESSAGE };
  }

  const record = await deps.prisma.verification.findFirst({ where: { identifier: email } });
  const isExpired = !record || record.expiresAt <= now;
  const isValid = !isExpired && hashesMatch(record.value, hashOtpCode(input.code.trim()));

  if (!isValid) {
    const nextLock = await recordFailedAttempt(deps.prisma, email, now);
    if (nextLock.locked) {
      return { ok: false, status: 429, locked: true, message: LOCKOUT_MESSAGE };
    }
    return { ok: false, status: 400, message: "Code is wrong or expired. Send a new one." };
  }

  await deps.prisma.verification.deleteMany({ where: { identifier: email } });
  await clearEmailLockout(deps.prisma, email);
  const sessionToken = await createSessionForEmail(deps.prisma, {
    email,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
    now,
  });
  return { ok: true, status: 200, sessionToken };
}
