import { afterEach, describe, expect, it, vi } from "vitest";
import { GET as reconcileGet } from "@/app/api/cron/reconcile-payments/route";
import type { PrismaClient } from "@/generated/prisma";
import {
  reconcileTransactions,
  verifyCronSecret,
  type FlutterwaveTransaction,
} from "@/server/payments/reconcile";

interface FakePayment {
  id: string;
  txRef: string;
  transactionId: string | null;
  userId: string | null;
  planId: string;
  amount: number;
  currency: string;
  status: string;
}

function createFakeReconcilePrisma() {
  const payments = new Map<string, FakePayment>();
  const logs: Array<{ event: string; status: string; txRef: string; message: string | null }> = [];

  const prisma = {
    payment: {
      findUnique: vi.fn(async ({ where }: { where: { txRef: string } }) => {
        return payments.get(where.txRef) ?? null;
      }),
      create: vi.fn(async ({ data }: { data: FakePayment }) => {
        payments.set(data.txRef, data);
        return data;
      }),
      update: vi.fn(
        async ({ where, data }: { where: { id: string }; data: Partial<FakePayment> }) => {
          for (const [key, row] of payments.entries()) {
            if (row.id === where.id) {
              const next = { ...row, ...data };
              payments.set(key, next);
              return next;
            }
          }
          return null;
        },
      ),
    },
    paymentLog: {
      create: vi.fn(
        async ({
          data,
        }: {
          data: { event: string; status: string; txRef: string; message: string | null };
        }) => {
          logs.push(data);
          return data;
        },
      ),
    },
  } as unknown as PrismaClient;

  return { prisma, payments, logs };
}

describe("cron secret guard", () => {
  afterEach(() => {
    delete process.env.CRON_SECRET;
  });

  it("rejects missing or wrong Bearer secrets with 401", async () => {
    process.env.CRON_SECRET = "super-secret-cron-value";
    expect(verifyCronSecret("Bearer super-secret-cron-value")).toBe(true);
    expect(verifyCronSecret("Bearer wrong")).toBe(false);
    expect(verifyCronSecret(null)).toBe(false);

    const res = await reconcileGet(
      new Request("http://localhost:3000/api/cron/reconcile-payments", {
        headers: { authorization: "Bearer wrong" },
      }),
    );
    expect(res.status).toBe(401);
  });
});

describe("reconcileTransactions", () => {
  it("inserts missing rows in kobo, fixes wrong statuses, and preserves refunds", async () => {
    const { prisma, payments, logs } = createFakeReconcilePrisma();
    payments.set("tx-pending", {
      id: "p-1",
      txRef: "tx-pending",
      transactionId: null,
      userId: null,
      planId: "pro",
      amount: 500_000,
      currency: "NGN",
      status: "pending",
    });
    payments.set("tx-refunded", {
      id: "p-2",
      txRef: "tx-refunded",
      transactionId: "222",
      userId: null,
      planId: "starter",
      amount: 200_000,
      currency: "NGN",
      status: "refunded",
    });
    payments.set("tx-match", {
      id: "p-3",
      txRef: "tx-match",
      transactionId: "333",
      userId: null,
      planId: "starter",
      amount: 200_000,
      currency: "NGN",
      status: "successful",
    });

    const remote: FlutterwaveTransaction[] = [
      { id: "100", tx_ref: "tx-missing", amount: 2000, currency: "NGN", status: "successful" },
      { id: "111", tx_ref: "tx-pending", amount: 5000, currency: "NGN", status: "successful" },
      { id: "222", tx_ref: "tx-refunded", amount: 2000, currency: "NGN", status: "successful" },
      { id: "333", tx_ref: "tx-match", amount: 2000, currency: "NGN", status: "successful" },
    ];

    const summary = await reconcileTransactions(prisma, remote);
    expect(summary).toEqual({ checked: 4, inserted: 1, updated: 1, skipped: 2 });
    expect(payments.get("tx-missing")?.amount).toBe(200_000);
    expect(payments.get("tx-pending")?.status).toBe("successful");
    expect(payments.get("tx-refunded")?.status).toBe("refunded");
    expect(logs.map((l) => l.event)).toEqual(["reconcile_inserted", "reconcile_status_fixed"]);
  });
});
