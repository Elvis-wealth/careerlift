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
  RESEND_COOLDOWN_SECONDS,
} from "@/server/auth/lockout";
import { sendLoginCodeEmail, sendWelcomeEmail } from "@/server/email/mailer";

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

function readHashSecret(override?: string): string {
  const secret = override ?? process.env.OTP_HASH_SECRET;
  if (!secret) {
    throw new Error("OTP hash secret is not configured.");
  }
  return secret;
}

/**
 * Uses HMAC-SHA256 so leaked 6-digit OTP hashes cannot be brute-forced offline.
 */
export function hashOtpCode(code: string, secret?: string): string {
  return createHmac("sha256", readHashSecret(secret)).update(code).digest("hex");
}

export function hashIpAddress(ipAddress: string, secret = process.env.IP_HASH_SECRET): string {
  if (!secret) {
    throw new Error("IP hash secret is not configured.");
  }
  return createHmac("sha256", secret).update(ipAddress).digest("hex");
}

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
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

/**
 * Atomically checks and increments per-IP rate limits inside a DB transaction.
 */
export async function checkIpRateLimit(
  prisma: PrismaClient,
  ipAddress: string,
  now = new Date(),
): Promise<boolean> {
  const key = `auth:${hashIpAddress(ipAddress)}`;
  const nowMs = BigInt(now.getTime());
  const windowMs = BigInt(RATE_LIMIT_WINDOW_SECONDS * 1000);

  return prisma.$transaction(async (tx) => {
    const existing = await tx.rateLimit.findUnique({ where: { key } });
    if (!existing || nowMs - existing.lastRequest >= windowMs) {
      await tx.rateLimit.upsert({
        where: { key },
        create: { id: randomUUID(), key, count: 1, lastRequest: nowMs },
        update: { count: 1, lastRequest: nowMs },
      });
      return true;
    }
    if (existing.count >= RATE_LIMIT_MAX_REQUESTS) return false;
    await tx.rateLimit.update({ where: { key }, data: { count: { increment: 1 } } });
    return true;
  });
}

async function isInResendCooldown(
  prisma: PrismaClient,
  email: string,
  now: Date,
): Promise<boolean> {
  const latest = await prisma.verification.findFirst({
    where: { identifier: email },
    orderBy: { createdAt: "desc" },
  });
  if (!latest?.createdAt) return false;
  return now.getTime() - latest.createdAt.getTime() < RESEND_COOLDOWN_SECONDS * 1000;
}

export async function requestLoginCode(
  input: { email: string; ipAddress: string },
  deps: AuthDeps,
): Promise<AuthResult> {
  const now = deps.now ?? new Date();
  const email = normalizeEmail(input.email);

  if (!(await checkIpRateLimit(deps.prisma, input.ipAddress, now))) {
    return { ok: false, status: 429, message: "Too many requests. Try again shortly." };
  }
  if ((await getEmailLockout(deps.prisma, email, now)).locked) {
    return { ok: false, status: 429, locked: true, message: LOCKOUT_MESSAGE };
  }
  if (await isInResendCooldown(deps.prisma, email, now)) {
    return {
      ok: false,
      status: 429,
      message: "Please wait 60 seconds before requesting a new code.",
    };
  }

  const code = generateLoginCode();
  const expiresAt = new Date(now.getTime() + OTP_EXPIRES_SECONDS * 1000);
  // Cancel any earlier code and store the new one atomically so only the newest code works.
  await deps.prisma.$transaction(async (tx) => {
    await tx.verification.deleteMany({ where: { identifier: email } });
    await tx.verification.create({
      data: {
        id: randomUUID(),
        identifier: email,
        value: hashOtpCode(code),
        expiresAt,
        createdAt: now,
      },
    });
  });
  await sendLoginCodeEmail({ to: email, code }, deps.transport);
  return { ok: true, status: 200 };
}

function isUniqueConstraintError(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("code" in error)) return false;
  return (error as { code?: unknown }).code === "P2002";
}

async function findOrCreateUser(
  prisma: PrismaClient,
  email: string,
): Promise<{ id: string; isNewUser: boolean }> {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    if (!existing.emailVerified) {
      await prisma.user.update({ where: { id: existing.id }, data: { emailVerified: true } });
    }
    return { id: existing.id, isNewUser: false };
  }

  try {
    const created = await prisma.user.create({
      data: {
        id: randomUUID(),
        name: email.split("@")[0] ?? "Graduate",
        email,
        emailVerified: true,
      },
    });
    return { id: created.id, isNewUser: true };
  } catch (error) {
    // A concurrent verify created this email first; return that existing user.
    if (!isUniqueConstraintError(error)) throw error;
    const raced = await prisma.user.findUnique({ where: { email } });
    if (!raced) throw error;
    if (!raced.emailVerified) {
      await prisma.user.update({ where: { id: raced.id }, data: { emailVerified: true } });
    }
    return { id: raced.id, isNewUser: false };
  }
}

async function createSessionForEmail(
  prisma: PrismaClient,
  meta: {
    email: string;
    ipAddress: string;
    userAgent?: string;
    now: Date;
    transport?: MailTransport;
  },
): Promise<string> {
  const { id: userId, isNewUser } = await findOrCreateUser(prisma, meta.email);
  const rawToken = createSessionToken();
  const expiresAt = new Date(meta.now.getTime() + SESSION_MAX_AGE_SECONDS * 1000);
  await prisma.session.create({
    data: {
      id: randomUUID(),
      token: hashSessionToken(rawToken),
      userId,
      expiresAt,
      ipAddress: hashIpAddress(meta.ipAddress),
      userAgent: meta.userAgent ?? null,
    },
  });

  if (isNewUser) {
    // Fire-and-forget so the welcome email never blocks code sending or sign-in.
    void sendWelcomeEmail({ to: meta.email }, meta.transport).catch(() => undefined);
  }
  return rawToken;
}

export async function verifyLoginCode(
  input: { email: string; code: string; ipAddress: string; userAgent?: string },
  deps: AuthDeps,
): Promise<AuthResult> {
  const now = deps.now ?? new Date();
  const email = normalizeEmail(input.email);

  if (!(await checkIpRateLimit(deps.prisma, input.ipAddress, now))) {
    return { ok: false, status: 429, message: "Too many requests. Try again shortly." };
  }
  if ((await getEmailLockout(deps.prisma, email, now)).locked) {
    return { ok: false, status: 429, locked: true, message: LOCKOUT_MESSAGE };
  }

  // Count the attempt atomically BEFORE checking the code so parallel guesses cannot bypass lockout.
  const attemptLock = await recordFailedAttempt(deps.prisma, email, now);
  const record = await deps.prisma.verification.findFirst({ where: { identifier: email } });
  const isExpired = !record || record.expiresAt <= now;
  const isValid = !isExpired && hashesMatch(record.value, hashOtpCode(input.code.trim()));

  if (!isValid) {
    if (attemptLock.locked) {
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
    transport: deps.transport,
  });
  return { ok: true, status: 200, sessionToken };
}
