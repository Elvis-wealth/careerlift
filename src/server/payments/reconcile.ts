import { randomUUID, timingSafeEqual } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma";
import type { SupportedCurrency } from "@/lib/payment-plan-types";
import { activateSubscription } from "@/server/payments/entitlements";
import { readTestSecretKey, type FetchLike } from "@/server/payments/flutterwave-test";
import { toSmallestUnit } from "@/server/payments/plans";

const FLW_API_BASE = "https://api.flutterwave.com/v3";
const HOURS_48_MS = 48 * 60 * 60 * 1000;

export interface FlutterwaveTransaction {
  id: number | string;
  tx_ref: string;
  amount: number;
  currency: string;
  status: string;
  meta?: { planId?: string };
}

export interface ReconcileSummary {
  checked: number;
  inserted: number;
  updated: number;
  skipped: number;
}

/**
 * Verifies Vercel Cron's Authorization: Bearer <CRON_SECRET> header safely.
 */
export function verifyCronSecret(
  authHeader: string | null,
  expectedSecret = process.env.CRON_SECRET,
): boolean {
  const expected = (expectedSecret ?? "").trim();
  if (!authHeader || !expected) return false;
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  const received = match?.[1]?.trim() ?? "";
  if (!received) return false;
  const a = Buffer.from(received, "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function normalizeStatus(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower === "successful") return "successful";
  if (lower === "failed" || lower === "cancelled") return lower;
  return "pending";
}

function normalizeCurrency(raw: string): SupportedCurrency {
  return raw.toUpperCase() === "USD" ? "USD" : "NGN";
}

export async function fetchRecentFlutterwaveTransactions(input?: {
  now?: Date;
  fetchFn?: FetchLike;
  secretKey?: string;
}): Promise<FlutterwaveTransaction[]> {
  const now = input?.now ?? new Date();
  const fromDate = new Date(now.getTime() - HOURS_48_MS);
  const secretKey = readTestSecretKey(input?.secretKey);
  const fetcher = input?.fetchFn ?? fetch;
  const url = `${FLW_API_BASE}/transactions?from=${formatDate(fromDate)}&to=${formatDate(now)}`;
  const response = await fetcher(url, {
    method: "GET",
    headers: { Authorization: `Bearer ${secretKey}` },
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Could not fetch Flutterwave transactions.");
  const payload = (await response.json()) as { status?: string; data?: FlutterwaveTransaction[] };
  if (payload.status !== "success" || !Array.isArray(payload.data)) {
    throw new Error("Unexpected Flutterwave transactions response.");
  }
  return payload.data;
}

async function logReconcileFix(
  prisma: PrismaClient,
  input: {
    paymentId: string;
    txRef: string;
    transactionId: string;
    event: "reconcile_inserted" | "reconcile_status_fixed";
    status: string;
    amount: number;
    currency: SupportedCurrency;
    message: string;
  },
): Promise<void> {
  await prisma.paymentLog.create({
    data: {
      id: randomUUID(),
      paymentId: input.paymentId,
      txRef: input.txRef,
      transactionId: input.transactionId,
      event: input.event,
      status: input.status,
      source: "cron",
      amount: input.amount,
      currency: input.currency,
      message: input.message,
    },
  });
}

interface NormalizedTx {
  txRef: string;
  transactionId: string;
  planId: string;
  amountMinor: number;
  currency: SupportedCurrency;
  status: string;
}

async function insertMissingPayment(prisma: PrismaClient, tx: NormalizedTx): Promise<void> {
  const created = await prisma.payment.create({
    data: {
      id: randomUUID(),
      txRef: tx.txRef,
      transactionId: tx.transactionId,
      planId: tx.planId,
      amount: tx.amountMinor,
      currency: tx.currency,
      status: tx.status,
    },
  });
  await logReconcileFix(prisma, {
    paymentId: created.id,
    txRef: tx.txRef,
    transactionId: tx.transactionId,
    event: "reconcile_inserted",
    status: tx.status,
    amount: tx.amountMinor,
    currency: tx.currency,
    message: "missing row created from Flutterwave",
  });
}

async function fixExistingPayment(
  prisma: PrismaClient,
  existing: { id: string; status: string; userId: string | null; planId: string },
  tx: NormalizedTx,
): Promise<void> {
  await prisma.payment.update({
    where: { id: existing.id },
    data: {
      status: tx.status,
      transactionId: tx.transactionId,
      amount: tx.amountMinor,
      currency: tx.currency,
    },
  });
  if (tx.status === "successful" && existing.userId) {
    await activateSubscription(prisma, { userId: existing.userId, planId: existing.planId });
  }
  await logReconcileFix(prisma, {
    paymentId: existing.id,
    txRef: tx.txRef,
    transactionId: tx.transactionId,
    event: "reconcile_status_fixed",
    status: tx.status,
    amount: tx.amountMinor,
    currency: tx.currency,
    message: `from=${existing.status} to=${tx.status}`,
  });
}

async function reconcileSingleTransaction(
  prisma: PrismaClient,
  tx: FlutterwaveTransaction,
): Promise<"inserted" | "updated" | "skipped"> {
  const txRef = tx.tx_ref?.trim();
  const transactionId = String(tx.id ?? "").trim();
  if (!txRef || !transactionId) return "skipped";
  const currency = normalizeCurrency(tx.currency);
  const normalized: NormalizedTx = {
    txRef,
    transactionId,
    planId: tx.meta?.planId ?? "starter",
    amountMinor: toSmallestUnit(tx.amount, currency),
    currency,
    status: normalizeStatus(tx.status),
  };
  const existing = await prisma.payment.findUnique({ where: { txRef } });
  if (!existing) {
    await insertMissingPayment(prisma, normalized);
    return "inserted";
  }
  if (existing.status === "refunded" || existing.status === "partially_refunded") return "skipped";
  if (existing.status === normalized.status && existing.transactionId === transactionId) {
    return "skipped";
  }
  await fixExistingPayment(prisma, existing, normalized);
  return "updated";
}

export async function reconcileTransactions(
  prisma: PrismaClient,
  transactions: FlutterwaveTransaction[],
): Promise<ReconcileSummary> {
  const summary: ReconcileSummary = {
    checked: transactions.length,
    inserted: 0,
    updated: 0,
    skipped: 0,
  };
  for (const tx of transactions) {
    const outcome = await reconcileSingleTransaction(prisma, tx);
    summary[outcome] += 1;
  }
  return summary;
}
