import { randomUUID, timingSafeEqual } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma";
import { activateSubscription } from "@/server/payments/entitlements";
import {
  TEST_PAYMENT_AMOUNT_MINOR,
  TEST_PAYMENT_CURRENCY,
} from "@/server/payments/flutterwave-test";

export type PaymentLogSource = "server" | "return" | "webhook";

export interface VerifiedPaymentRecord {
  txRef: string;
  transactionId: string;
  userId?: string | null;
  planId?: string;
  amount: number;
  currency: string;
}

export interface PaymentLogInput {
  paymentId?: string | null;
  txRef: string;
  transactionId?: string | null;
  event: string;
  status: string;
  source: PaymentLogSource;
  amount?: number | null;
  currency?: string | null;
  message?: string | null;
}

function isUniqueConstraintError(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("code" in error)) return false;
  return (error as { code?: unknown }).code === "P2002";
}

/**
 * Compares the Flutterwave verif-hash header against FLW_SECRET_HASH
 * using a constant-time comparison.
 */
export function verifyWebhookHash(
  receivedHash: string | null,
  expectedHash = process.env.FLW_SECRET_HASH,
): boolean {
  const received = (receivedHash ?? "").trim();
  const expected = (expectedHash ?? "").trim();
  if (!received || !expected) return false;
  const receivedBuf = Buffer.from(received, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (receivedBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(receivedBuf, expectedBuf);
}

/**
 * Writes a standard audit entry to paymentLog without storing secrets, emails, or card data.
 */
export async function appendPaymentLog(
  prisma: PrismaClient,
  input: PaymentLogInput,
): Promise<void> {
  await prisma.paymentLog.create({
    data: {
      id: randomUUID(),
      paymentId: input.paymentId ?? null,
      txRef: input.txRef,
      transactionId: input.transactionId ?? null,
      event: input.event,
      status: input.status,
      source: input.source,
      amount: input.amount ?? null,
      currency: input.currency ?? null,
      message: input.message ?? null,
    },
  });
}

/**
 * Creates a pending payment record and logs checkout_started.
 * Idempotent by txRef so retried checkout requests reuse the same row.
 */
export async function createPendingPayment(
  prisma: PrismaClient,
  input: {
    txRef: string;
    userId?: string | null;
    planId?: string;
    amount?: number;
    currency?: string;
  },
): Promise<{ id: string }> {
  const amount = input.amount ?? TEST_PAYMENT_AMOUNT_MINOR;
  const currency = input.currency ?? TEST_PAYMENT_CURRENCY;
  const planId = input.planId ?? "starter";

  const payment = await prisma.payment.upsert({
    where: { txRef: input.txRef },
    update: {},
    create: {
      id: randomUUID(),
      txRef: input.txRef,
      userId: input.userId ?? null,
      planId,
      amount,
      currency,
      status: "pending",
    },
  });

  await appendPaymentLog(prisma, {
    paymentId: payment.id,
    txRef: input.txRef,
    event: "checkout_started",
    status: "pending",
    source: "server",
    amount,
    currency,
    message: `plan=${planId}`,
  });

  return { id: payment.id };
}

async function claimPaymentAtomically(
  prisma: PrismaClient,
  input: VerifiedPaymentRecord,
): Promise<{ paymentId: string | null; alreadyRecorded: boolean }> {
  try {
    const updated = await prisma.payment.updateMany({
      where: { txRef: input.txRef, status: { not: "successful" } },
      data: {
        transactionId: input.transactionId,
        status: "successful",
        amount: input.amount,
        currency: input.currency,
      },
    });
    const existing = await prisma.payment.findUnique({ where: { txRef: input.txRef } });
    if (existing) {
      return { paymentId: existing.id, alreadyRecorded: updated.count === 0 };
    }
    const created = await prisma.payment.create({
      data: {
        id: randomUUID(),
        txRef: input.txRef,
        transactionId: input.transactionId,
        userId: input.userId ?? null,
        planId: input.planId ?? "starter",
        amount: input.amount,
        currency: input.currency,
        status: "successful",
      },
    });
    return { paymentId: created.id, alreadyRecorded: false };
  } catch (error) {
    if (!isUniqueConstraintError(error)) throw error;
    const raced = await prisma.payment.findUnique({ where: { txRef: input.txRef } });
    return { paymentId: raced?.id ?? null, alreadyRecorded: true };
  }
}

/**
 * Records a verified Flutterwave payment atomically and idempotently.
 * Handles concurrent duplicate webhooks safely without double-recording or throwing P2002.
 */
export async function recordVerifiedPayment(
  prisma: PrismaClient,
  input: VerifiedPaymentRecord,
  source: PaymentLogSource = "webhook",
): Promise<{ alreadyRecorded: boolean }> {
  const { paymentId, alreadyRecorded } = await claimPaymentAtomically(prisma, input);

  if (!alreadyRecorded && paymentId) {
    const paymentRow = await prisma.payment.findUnique({ where: { txRef: input.txRef } });
    const targetUserId = paymentRow?.userId ?? input.userId ?? null;
    if (targetUserId) {
      await activateSubscription(prisma, {
        userId: targetUserId,
        planId: paymentRow?.planId ?? input.planId ?? "starter",
      });
    }
  }

  await appendPaymentLog(prisma, {
    paymentId,
    txRef: input.txRef,
    transactionId: input.transactionId,
    event: alreadyRecorded ? `${source}_duplicate` : `${source}_verified`,
    status: "successful",
    source,
    amount: input.amount,
    currency: input.currency,
    message: alreadyRecorded ? "duplicate event ignored" : null,
  });

  return { alreadyRecorded };
}
