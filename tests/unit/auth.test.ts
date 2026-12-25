import { beforeEach, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma";
import {
  hashIpAddress,
  hashOtpCode,
  hashSessionToken,
  requestLoginCode,
  verifyLoginCode,
} from "@/server/auth/auth";
import {
  LOCKOUT_MS,
  MAX_FAILED_ATTEMPTS,
  OTP_EXPIRES_SECONDS,
  RESEND_COOLDOWN_SECONDS,
} from "@/server/auth/lockout";

interface VerificationRow {
  id: string;
  identifier: string;
  value: string;
  expiresAt: Date;
  createdAt: Date;
}

interface LockRow {
  email: string;
  failedAttempts: number;
  lockedUntil: Date | null;
}

interface RateRow {
  id: string;
  key: string;
  count: number;
  lastRequest: bigint;
}

interface UserRow {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
}

interface SessionRow {
  id: string;
  token: string;
  userId: string;
  expiresAt: Date;
  ipAddress: string | null;
}

function createFakeStore() {
  const verifications = new Map<string, VerificationRow>();
  const locks = new Map<string, LockRow>();
  const rates = new Map<string, RateRow>();
  const users = new Map<string, UserRow>();
  const sessions = new Map<string, SessionRow>();

  const db = {
    verification: {
      deleteMany: async ({ where }: { where: { identifier: string } }) => {
        verifications.delete(where.identifier);
        return { count: 1 };
      },
      create: async ({ data }: { data: VerificationRow }) => {
        verifications.set(data.identifier, data);
        return data;
      },
      findFirst: async ({ where }: { where: { identifier: string } }) =>
        verifications.get(where.identifier) ?? null,
    },
    emailLockout: {
      findUnique: async ({ where }: { where: { email: string } }) => locks.get(where.email) ?? null,
      deleteMany: async ({ where }: { where: { email: string } }) => {
        locks.delete(where.email);
        return { count: 1 };
      },
    },
    rateLimit: {
      findUnique: async ({ where }: { where: { key: string } }) => rates.get(where.key) ?? null,
      upsert: async ({
        where,
        create,
        update,
      }: {
        where: { key: string };
        create: RateRow;
        update: Partial<RateRow>;
      }) => {
        const current = rates.get(where.key);
        const next: RateRow = current ? { ...current, ...update } : { ...create };
        rates.set(where.key, next);
        return next;
      },
      update: async ({
        where,
        data,
      }: {
        where: { key: string };
        data: { count: { increment: number } };
      }) => {
        const current = rates.get(where.key)!;
        const next = { ...current, count: current.count + data.count.increment };
        rates.set(where.key, next);
        return next;
      },
    },
    user: {
      findUnique: async ({ where }: { where: { email: string } }) => users.get(where.email) ?? null,
      create: async ({ data }: { data: UserRow }) => {
        users.set(data.email, data);
        return data;
      },
      update: async ({ where, data }: { where: { id: string }; data: Partial<UserRow> }) => {
        const user = [...users.values()].find((u) => u.id === where.id)!;
        Object.assign(user, data);
        return user;
      },
    },
    session: {
      create: async ({ data }: { data: SessionRow }) => {
        sessions.set(data.token, data);
        return data;
      },
    },
    $transaction: async <T>(fn: (tx: unknown) => Promise<T>) => fn(db),
    $queryRaw: async (_strings: unknown, ...values: unknown[]) => {
      const email = values[0] as string;
      const now = values[1] as Date;
      const lockAt = values[4] as Date;
      const current = locks.get(email);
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
      locks.set(email, next);
      return [{ failedAttempts: next.failedAttempts, lockedUntil: next.lockedUntil }];
    },
  };

  return { prisma: db as unknown as PrismaClient, verifications, sessions, rates };
}

function createFakeMailer() {
  const sent: string[] = [];
  return {
    sent,
    transport: {
      sendMail: async (mail: { text: string }) => {
        const match = mail.text.match(/\b(\d{6})\b/);
        if (match?.[1]) sent.push(match[1]);
      },
    },
  };
}

describe("custom Prisma + crypto auth", () => {
  beforeEach(() => {
    process.env.IP_HASH_SECRET = "unit-test-ip-hash-key";
    process.env.OTP_HASH_SECRET = "unit-test-otp-hash-key";
  });

  it("HMAC-hashes OTP, IP, and hashes session token before storing", async () => {
    const store = createFakeStore();
    const mailer = createFakeMailer();
    const now = new Date("2026-12-25T10:00:00.000Z");

    const sent = await requestLoginCode(
      { email: "AMINA@example.com", ipAddress: "1.1.1.1" },
      { prisma: store.prisma, transport: mailer.transport, now },
    );
    expect(sent.ok).toBe(true);
    const code = mailer.sent[0]!;
    const expectedIpHash = hashIpAddress("1.1.1.1");
    expect(store.rates.has(`auth:${expectedIpHash}`)).toBe(true);
    expect(store.rates.has("auth:1.1.1.1")).toBe(false);
    expect(store.verifications.get("amina@example.com")?.value).toBe(hashOtpCode(code));

    const first = await verifyLoginCode(
      { email: "amina@example.com", code, ipAddress: "1.1.1.1" },
      { prisma: store.prisma, now },
    );
    expect(first.ok).toBe(true);
    const storedSession = store.sessions.get(hashSessionToken(first.sessionToken!));
    expect(storedSession?.ipAddress).toBe(expectedIpHash);
    expect(store.sessions.has(first.sessionToken!)).toBe(false);

    const second = await verifyLoginCode(
      { email: "amina@example.com", code, ipAddress: "1.1.1.1" },
      { prisma: store.prisma, now },
    );
    expect(second.ok).toBe(false);
  });

  it("enforces 60s server resend cooldown, cancels old code, and rejects expired codes", async () => {
    const store = createFakeStore();
    const mailer = createFakeMailer();
    const now = new Date("2026-12-25T10:00:00.000Z");

    await requestLoginCode(
      { email: "emeka@example.com", ipAddress: "1.1.1.2" },
      { prisma: store.prisma, transport: mailer.transport, now },
    );
    const tooSoon = await requestLoginCode(
      { email: "emeka@example.com", ipAddress: "1.1.1.2" },
      { prisma: store.prisma, transport: mailer.transport, now: new Date(now.getTime() + 10_000) },
    );
    expect(tooSoon.status).toBe(429);

    const later = new Date(now.getTime() + RESEND_COOLDOWN_SECONDS * 1000);
    await requestLoginCode(
      { email: "emeka@example.com", ipAddress: "1.1.1.2" },
      { prisma: store.prisma, transport: mailer.transport, now: later },
    );
    const [oldCode, newCode] = mailer.sent;
    const oldTry = await verifyLoginCode(
      { email: "emeka@example.com", code: oldCode!, ipAddress: "1.1.1.2" },
      { prisma: store.prisma, now: later },
    );
    expect(oldTry.ok).toBe(false);

    const expiredTry = await verifyLoginCode(
      { email: "emeka@example.com", code: newCode!, ipAddress: "1.1.1.2" },
      { prisma: store.prisma, now: new Date(later.getTime() + OTP_EXPIRES_SECONDS * 1000) },
    );
    expect(expiredTry.ok).toBe(false);
  });

  it("locks on 5 wrong tries, blocks resend while locked, and unlocks after 15 minutes", async () => {
    const store = createFakeStore();
    const mailer = createFakeMailer();
    const now = new Date("2026-12-25T10:00:00.000Z");

    await requestLoginCode(
      { email: "folake@example.com", ipAddress: "1.1.1.3" },
      { prisma: store.prisma, transport: mailer.transport, now },
    );

    for (let i = 0; i < MAX_FAILED_ATTEMPTS; i += 1) {
      await verifyLoginCode(
        { email: "folake@example.com", code: "000000", ipAddress: "1.1.1.3" },
        { prisma: store.prisma, now },
      );
    }

    const blockedResend = await requestLoginCode(
      { email: "folake@example.com", ipAddress: "1.1.1.3" },
      { prisma: store.prisma, transport: mailer.transport, now },
    );
    expect(blockedResend.status).toBe(429);
    expect(blockedResend.locked).toBe(true);

    const afterLock = await requestLoginCode(
      { email: "folake@example.com", ipAddress: "1.1.1.3" },
      {
        prisma: store.prisma,
        transport: mailer.transport,
        now: new Date(now.getTime() + LOCKOUT_MS),
      },
    );
    expect(afterLock.ok).toBe(true);
  });
});
