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
 * Atomically increments failedAttempts with a single INSERT ... ON CONFLICT
 * ... DO UPDATE so concurrent guesses cannot slip past the 5-attempt lockout.
 */
export async function recordFailedAttempt(
  prisma: PrismaClient,
  rawEmail: string,
  now = new Date(),
): Promise<LockoutStatus> {
  const email = normalizeEmail(rawEmail);
  const lockAt = new Date(now.getTime() + LOCKOUT_MS);
  const rows = await prisma.$queryRaw<Array<{ failedAttempts: number; lockedUntil: Date | null }>>`
    INSERT INTO "emailLockout" ("email", "failedAttempts", "lockedUntil", "updatedAt")
    VALUES (${email}, 1, NULL, NOW())
    ON CONFLICT ("email") DO UPDATE SET
      "failedAttempts" = CASE
        WHEN "emailLockout"."lockedUntil" > ${now} THEN "emailLockout"."failedAttempts"
        WHEN "emailLockout"."lockedUntil" IS NOT NULL THEN 1
        ELSE "emailLockout"."failedAttempts" + 1
      END,
      "lockedUntil" = CASE
        WHEN "emailLockout"."lockedUntil" > ${now} THEN "emailLockout"."lockedUntil"
        WHEN (
          CASE WHEN "emailLockout"."lockedUntil" IS NOT NULL THEN 1 ELSE "emailLockout"."failedAttempts" + 1 END
        ) >= ${MAX_FAILED_ATTEMPTS} THEN ${lockAt}
        ELSE NULL
      END,
      "updatedAt" = NOW()
    RETURNING "failedAttempts", "lockedUntil"
  `;

  const row = rows[0];
  return {
    locked: Boolean(row?.lockedUntil && row.lockedUntil > now),
    lockedUntil: row?.lockedUntil ?? null,
  };
}

export async function clearEmailLockout(prisma: PrismaClient, rawEmail: string): Promise<void> {
  const email = normalizeEmail(rawEmail);
  await prisma.emailLockout.deleteMany({ where: { email } });
}
