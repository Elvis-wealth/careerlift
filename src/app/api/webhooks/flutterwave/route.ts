import { NextResponse } from "next/server";
import { getDb } from "@/server/data/db";
import {
  isPaymentsTestModeEnabled,
  TEST_PAYMENT_AMOUNT_MINOR,
  TEST_PAYMENT_CURRENCY,
  verifyTestPayment,
} from "@/server/payments/flutterwave-test";
import type { SupportedCurrency } from "@/lib/payment-plans";
import {
  appendPaymentLog,
  recordVerifiedPayment,
  verifyWebhookHash,
} from "@/server/payments/record-payment";

interface FlutterwaveWebhookPayload {
  event?: string;
  data?: {
    id?: number | string;
    tx_ref?: string;
    status?: string;
  };
}

async function verifyWebhookPayment(
  txRef: string,
  transactionId: string,
  expected: { id: string | null; planId: string; amount: number; currency: SupportedCurrency },
): Promise<boolean> {
  const verification = await verifyTestPayment({
    transactionId,
    expectedTxRef: txRef,
    expectedAmountMinor: expected.amount,
    expectedCurrency: expected.currency,
  });
  if (verification.confirmed) return true;
  await appendPaymentLog(getDb(), {
    paymentId: expected.id,
    txRef,
    transactionId,
    event: "webhook_rejected",
    status: "failed",
    source: "webhook",
    message: verification.reason,
  });
  return false;
}

async function processWebhookTransaction(
  txRef: string,
  transactionId: string,
  reportedStatus: string,
): Promise<NextResponse> {
  const prisma = getDb();
  const existing = await prisma.payment.findUnique({ where: { txRef } });
  const expected = {
    id: existing?.id ?? null,
    planId: existing?.planId ?? "starter",
    amount: existing?.amount ?? TEST_PAYMENT_AMOUNT_MINOR,
    currency: (existing?.currency === "USD" ? "USD" : TEST_PAYMENT_CURRENCY) as SupportedCurrency,
  };
  await appendPaymentLog(prisma, {
    paymentId: expected.id,
    txRef,
    transactionId,
    event: "webhook_received",
    status: reportedStatus,
    source: "webhook",
  });
  if (!(await verifyWebhookPayment(txRef, transactionId, expected))) {
    return NextResponse.json({ received: true, verified: false }, { status: 200 });
  }
  await recordVerifiedPayment(
    prisma,
    {
      txRef,
      transactionId,
      planId: expected.planId,
      amount: expected.amount,
      currency: expected.currency,
    },
    "webhook",
  );
  return NextResponse.json({ received: true, verified: true }, { status: 200 });
}

export async function POST(request: Request): Promise<NextResponse> {
  if (!isPaymentsTestModeEnabled()) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }
  if (!verifyWebhookHash(request.headers.get("verif-hash"))) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  let payload: FlutterwaveWebhookPayload;
  try {
    payload = (await request.json()) as FlutterwaveWebhookPayload;
  } catch {
    return NextResponse.json({ message: "Invalid payload" }, { status: 400 });
  }

  const rawId = payload.data?.id;
  const txRef = payload.data?.tx_ref?.trim();
  const transactionId = rawId !== undefined ? String(rawId).trim() : "";
  if (!txRef || !transactionId) {
    return NextResponse.json({ received: true }, { status: 200 });
  }

  return processWebhookTransaction(txRef, transactionId, payload.data?.status ?? "unknown");
}
