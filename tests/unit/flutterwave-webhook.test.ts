import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as webhookPost } from "@/app/api/webhooks/flutterwave/route";
import type { PrismaClient } from "@/generated/prisma";
import {
  createPendingPayment,
  recordVerifiedPayment,
  verifyWebhookHash,
} from "@/server/payments/record-payment";

function createFakePaymentPrisma() {
  const rows = new Map<
    string,
    {
      id: string;
      txRef: string;
      transactionId: string | null;
      userId: string | null;
      planId: string;
      amount: number;
      currency: string;
      status: string;
    }
  >();
  const logs: Array<{ event: string; status: string; source: string; txRef: string }> = [];

  const prisma = {
    payment: {
      findUnique: vi.fn(async ({ where }: { where: { txRef: string } }) => {
        return rows.get(where.txRef) ?? null;
      }),
      upsert: vi.fn(
        async ({
          where,
          update,
          create,
        }: {
          where: { txRef: string };
          update: Partial<{
            transactionId: string;
            status: string;
            amount: number;
            currency: string;
          }>;
          create: {
            id: string;
            txRef: string;
            transactionId: string | null;
            userId: string | null;
            planId: string;
            amount: number;
            currency: string;
            status: string;
          };
        }) => {
          const existing = rows.get(where.txRef);
          const next = existing ? { ...existing, ...update } : create;
          rows.set(where.txRef, next);
          return next;
        },
      ),
    },
    paymentLog: {
      create: vi.fn(
        async ({
          data,
        }: {
          data: { event: string; status: string; source: string; txRef: string };
        }) => {
          logs.push(data);
          return data;
        },
      ),
    },
  } as unknown as PrismaClient;

  return { prisma, rows, logs };
}

describe("Flutterwave webhook security", () => {
  afterEach(() => {
    delete process.env.PAYMENTS_TEST_MODE;
    delete process.env.FLW_SECRET_HASH;
  });

  it("compares verif-hash safely and rejects missing or wrong hashes", () => {
    expect(verifyWebhookHash("secret-123", "secret-123")).toBe(true);
    expect(verifyWebhookHash("wrong-123", "secret-123")).toBe(false);
    expect(verifyWebhookHash(null, "secret-123")).toBe(false);
    expect(verifyWebhookHash("secret-123", "")).toBe(false);
  });

  it("returns 404 when PAYMENTS_TEST_MODE is off", async () => {
    process.env.PAYMENTS_TEST_MODE = "false";
    const response = await webhookPost(
      new Request("http://localhost:3000/api/webhooks/flutterwave", { method: "POST" }),
    );
    expect(response.status).toBe(404);
  });

  it("returns 401 when verif-hash is missing or wrong", async () => {
    process.env.PAYMENTS_TEST_MODE = "true";
    process.env.FLW_SECRET_HASH = "expected-hash";

    const missing = await webhookPost(
      new Request("http://localhost:3000/api/webhooks/flutterwave", {
        method: "POST",
        body: JSON.stringify({}),
      }),
    );
    expect(missing.status).toBe(401);

    const wrong = await webhookPost(
      new Request("http://localhost:3000/api/webhooks/flutterwave", {
        method: "POST",
        headers: { "verif-hash": "bad-hash" },
        body: JSON.stringify({}),
      }),
    );
    expect(wrong.status).toBe(401);
  });
});

describe("payment logging and idempotency", () => {
  it("logs checkout_started, webhook_verified, and webhook_duplicate", async () => {
    const { prisma, rows, logs } = createFakePaymentPrisma();

    await createPendingPayment(prisma, {
      txRef: "cl-test-1",
      planId: "pro",
      amount: 500_000,
      currency: "NGN",
    });
    const first = await recordVerifiedPayment(
      prisma,
      {
        txRef: "cl-test-1",
        transactionId: "999",
        planId: "pro",
        amount: 500_000,
        currency: "NGN",
      },
      "webhook",
    );
    const second = await recordVerifiedPayment(
      prisma,
      {
        txRef: "cl-test-1",
        transactionId: "999",
        planId: "pro",
        amount: 500_000,
        currency: "NGN",
      },
      "webhook",
    );

    expect(first.alreadyRecorded).toBe(false);
    expect(second.alreadyRecorded).toBe(true);
    expect(rows.size).toBe(1);
    expect(rows.get("cl-test-1")?.amount).toBe(500_000);
    expect(rows.get("cl-test-1")?.status).toBe("successful");
    expect(logs.map((entry) => entry.event)).toEqual([
      "checkout_started",
      "webhook_verified",
      "webhook_duplicate",
    ]);
  });
});
