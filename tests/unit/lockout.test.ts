import { describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma";
import {
  clearEmailLockout,
  getEmailLockout,
  LOCKOUT_MS,
  MAX_FAILED_ATTEMPTS,
  recordFailedAttempt,
} from "@/server/auth/lockout";

interface LockRow {
  email: string;
  failedAttempts: number;
  lockedUntil: Date | null;
}

function createFakePrisma() {
  const rows = new Map<string, LockRow>();
  const db = {
    emailLockout: {
      findUnique: async ({ where }: { where: { email: string } }) => rows.get(where.email) ?? null,
      deleteMany: async ({ where }: { where: { email: string } }) => {
        rows.delete(where.email);
        return { count: 1 };
      },
    },
    $transaction: async <T>(fn: (tx: unknown) => Promise<T>) => fn(db),
    $queryRaw: async (_strings: unknown, ...values: unknown[]) => {
      const email = values[0] as string;
      const now = values[1] as Date;
      const lockAt = values[4] as Date;
      const current = rows.get(email);
      let next: LockRow;
      if (current?.lockedUntil && current.lockedUntil > now) {
        next = current;
      } else {
        const base = current?.lockedUntil ? 0 : (current?.failedAttempts ?? 0);
        const attempts = base + 1;
        next = {
          email,
          failedAttempts: attempts,
          lockedUntil: attempts >= MAX_FAILED_ATTEMPTS ? lockAt : null,
        };
      }
      rows.set(email, next);
      return [{ failedAttempts: next.failedAttempts, lockedUntil: next.lockedUntil }];
    },
  };
  return db as unknown as PrismaClient;
}

describe("email lockout helpers", () => {
  it("locks on the 5th failed attempt for 15 minutes and unlocks after expiry", async () => {
    const prisma = createFakePrisma();
    const start = new Date("2026-12-25T10:00:00.000Z");

    for (let i = 1; i < MAX_FAILED_ATTEMPTS; i += 1) {
      const status = await recordFailedAttempt(prisma, "AMINA@example.com", start);
      expect(status.locked).toBe(false);
    }

    const lockedStatus = await recordFailedAttempt(prisma, "amina@example.com", start);
    expect(lockedStatus.locked).toBe(true);
    expect(lockedStatus.lockedUntil?.getTime()).toBe(start.getTime() + LOCKOUT_MS);

    const stillLocked = await getEmailLockout(
      prisma,
      "amina@example.com",
      new Date(start.getTime() + LOCKOUT_MS - 1000),
    );
    expect(stillLocked.locked).toBe(true);

    const expired = await getEmailLockout(
      prisma,
      "amina@example.com",
      new Date(start.getTime() + LOCKOUT_MS),
    );
    expect(expired.locked).toBe(false);
  });

  it("clears failed attempts after successful verification", async () => {
    const prisma = createFakePrisma();
    const now = new Date("2026-12-25T10:00:00.000Z");

    await recordFailedAttempt(prisma, "emeka@example.com", now);
    await clearEmailLockout(prisma, "EMEKA@example.com");

    const status = await getEmailLockout(prisma, "emeka@example.com", now);
    expect(status.locked).toBe(false);
  });
});
