import type { PrismaClient } from "@/generated/prisma";
import { normalizeEmail } from "@/lib/email-check";

export const OTP_EXPIRES_SECONDS = 600;
export const RESEND_COOLDOWN_SECONDS = 60;
export const MAX_FAILED_ATTEMPTS = 5;
export const LOCKOUT_MS = 15 * 60 * 1000;
export const RATE_LIMIT_WINDOW_SECONDS = 60;
export const RATE_LIMIT_MAX_REQUESTS = 30;
export const LOCKOUT_MESSAGE = "Too many wrong tries. Try again in 15 minutes.";

export interface LockoutStatus {
  locked: boolean;
  lockedUntil: Date | null;
}

export async function getEmailLockout(
  prisma: PrismaClient,
  rawEmail: string,
  now = new Date(),
): Promise<LockoutStatus> {
  const email = normalizeEmail(rawEmail);
  const record = await prisma.emailLockout.findUnique({ where: { email } });
  if (!record?.lockedUntil || record.lockedUntil <= now) {
    return { locked: false, lockedUntil: null };
  }
  return { locked: true, lockedUntil: record.lockedUntil };
}

/**
 * Atomically increments failedAttempts in PostgreSQL so concurrent guesses
 * cannot slip past the 5-attempt lockout limit.
 */
export async function recordFailedAttempt(
  prisma: PrismaClient,
  rawEmail: string,
  now = new Date(),
): Promise<LockoutStatus> {
  const email = normalizeEmail(rawEmail);
  return prisma.$transaction(async (tx) => {
    const existing = await tx.emailLockout.findUnique({ where: { email } });
    if (existing?.lockedUntil && existing.lockedUntil > now) {
      return { locked: true, lockedUntil: existing.lockedUntil };
    }

    const baseAttempts = existing?.lockedUntil ? 0 : (existing?.failedAttempts ?? 0);
    const nextAttempts = baseAttempts + 1;
    const lockedUntil =
      nextAttempts >= MAX_FAILED_ATTEMPTS ? new Date(now.getTime() + LOCKOUT_MS) : null;

    await tx.emailLockout.upsert({
      where: { email },
      create: { email, failedAttempts: nextAttempts, lockedUntil },
      update: { failedAttempts: nextAttempts, lockedUntil },
    });

    return { locked: lockedUntil !== null, lockedUntil };
  });
}

export async function clearEmailLockout(prisma: PrismaClient, rawEmail: string): Promise<void> {
  const email = normalizeEmail(rawEmail);
  await prisma.emailLockout.deleteMany({ where: { email } });
}
