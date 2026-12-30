import { describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@/generated/prisma";
import { streamRoutedChatTurn } from "@/server/ai/chat";
import { cancelUserSubscription, evaluateSubscriptionAccess } from "@/server/payments/entitlements";
import { applyRefundToPayment } from "@/server/payments/refunds";

async function* fakeGeminiStream(chunks: string[]) {
  for (const text of chunks) {
    yield { text };
  }
}

function createFakeBillingPrisma() {
  const payments = new Map<
    string,
    {
      id: string;
      txRef: string;
      transactionId: string | null;
      userId: string | null;
      planId: string;
      amount: number;
      refundedAmountMinor: number;
      currency: string;
      status: string;
    }
  >();
  const subs = new Map<
    string,
    {
      id: string;
      userId: string;
      planId: string;
      status: string;
      autoRenew: boolean;
      currentPeriodEnd: Date;
      cancelledAt: Date | null;
    }
  >();
  const logs: Array<{ event: string; status: string }> = [];

  const prisma = {
    payment: {
      findUnique: vi.fn(async ({ where }: { where: { txRef: string } }) => {
        return payments.get(where.txRef) ?? null;
      }),
      update: vi.fn(
        async ({
          where,
          data,
        }: {
          where: { id: string };
          data: Partial<{ refundedAmountMinor: number; status: string }>;
        }) => {
          for (const [k, v] of payments.entries()) {
            if (v.id === where.id) {
              const next = { ...v, ...data };
              payments.set(k, next);
              return next;
            }
          }
          return null;
        },
      ),
    },
    subscription: {
      findUnique: vi.fn(async ({ where }: { where: { userId: string } }) => {
        return subs.get(where.userId) ?? null;
      }),
      update: vi.fn(
        async ({
          where,
          data,
        }: {
          where: { userId: string };
          data: Partial<{
            planId: string;
            status: string;
            autoRenew: boolean;
            currentPeriodEnd: Date;
            cancelledAt: Date | null;
          }>;
        }) => {
          const existing = subs.get(where.userId);
          if (!existing) return null;
          const next = { ...existing, ...data };
          subs.set(where.userId, next);
          return next;
        },
      ),
    },
    paymentLog: {
      create: vi.fn(async ({ data }: { data: { event: string; status: string } }) => {
        logs.push(data);
        return data;
      }),
    },
  } as unknown as PrismaClient;

  return { prisma, payments, subs, logs };
}

describe("paid-only DeepSeek routing", () => {
  it("keeps free users strictly on Gemini even for complex prompts", async () => {
    const geminiStream = vi.fn(async () => fakeGeminiStream(["Gemini reply."]));
    const deepseekCreate = vi.fn();
    const classifier = vi.fn();
    const out: string[] = [];

    for await (const chunk of streamRoutedChatTurn(
      "Help me review my CV line by line and tailor a cover letter.",
      {
        classifier: { models: { generateContent: classifier } },
        gemini: { models: { generateContentStream: geminiStream } },
        deepseek: { chat: { completions: { create: deepseekCreate } } },
      },
      { isPaidUser: false },
    )) {
      out.push(chunk);
    }

    expect(out.join("")).toBe("Gemini reply.");
    expect(geminiStream).toHaveBeenCalledTimes(1);
    expect(deepseekCreate).not.toHaveBeenCalled();
    expect(classifier).not.toHaveBeenCalled();
  });
});

describe("2-day grace period and cancellation", () => {
  it("keeps access during 2-day grace period and expires after", () => {
    const periodEnd = new Date("2026-12-10T00:00:00Z");
    const sub = { planId: "pro", status: "active", autoRenew: true, currentPeriodEnd: periodEnd };

    const inGrace = evaluateSubscriptionAccess(sub, new Date("2026-12-11T12:00:00Z"));
    expect(inGrace.isPaid).toBe(true);
    expect(inGrace.inGracePeriod).toBe(true);

    const expired = evaluateSubscriptionAccess(sub, new Date("2026-12-13T00:00:00Z"));
    expect(expired.isPaid).toBe(false);
    expect(expired.status).toBe("expired");
  });

  it("disables auto-renewal on cancel while preserving access until period end", async () => {
    const { prisma, subs } = createFakeBillingPrisma();
    const end = new Date("2027-01-31T00:00:00Z");
    subs.set("user-1", {
      id: "sub-1",
      userId: "user-1",
      planId: "pro",
      status: "active",
      autoRenew: true,
      currentPeriodEnd: end,
      cancelledAt: null,
    });

    const cancelled = await cancelUserSubscription(
      prisma,
      "user-1",
      new Date("2026-12-29T00:00:00Z"),
    );
    expect(cancelled?.status).toBe("cancelled");
    expect(cancelled?.autoRenew).toBe(false);
    expect(cancelled?.isPaid).toBe(true);
    expect(cancelled?.currentPeriodEnd).toBe(end.toISOString());
  });
});

describe("partial and full refunds", () => {
  it("downgrades or revokes on partial refund and revokes on full refund", async () => {
    const { prisma, payments, subs } = createFakeBillingPrisma();
    payments.set("tx-1", {
      id: "p-1",
      txRef: "tx-1",
      transactionId: "111",
      userId: "u-1",
      planId: "pro",
      amount: 500_000,
      refundedAmountMinor: 0,
      currency: "NGN",
      status: "successful",
    });
    subs.set("u-1", {
      id: "s-1",
      userId: "u-1",
      planId: "pro",
      status: "active",
      autoRenew: true,
      currentPeriodEnd: new Date("2027-03-01T00:00:00Z"),
      cancelledAt: null,
    });

    const partial = await applyRefundToPayment(prisma, {
      txRef: "tx-1",
      refundAmountMinor: 200_000,
      partialAction: "downgrade",
    });
    expect(partial.paymentStatus).toBe("partially_refunded");
    expect(partial.subscriptionAction).toBe("downgraded");
    expect(subs.get("u-1")?.planId).toBe("starter");

    const full = await applyRefundToPayment(prisma, {
      txRef: "tx-1",
      refundAmountMinor: 300_000,
    });
    expect(full.paymentStatus).toBe("refunded");
    expect(full.subscriptionAction).toBe("revoked");
    expect(subs.get("u-1")?.status).toBe("refunded");
    expect(subs.get("u-1")?.autoRenew).toBe(false);
  });
});
