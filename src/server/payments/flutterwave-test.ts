import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { getPaymentPlan, type PaymentPlanId } from "@/lib/payment-plans";

export const TEST_PAYMENT_AMOUNT = 2000;
export const TEST_PAYMENT_CURRENCY = "NGN";
export const TEST_PAYMENT_EMAIL = "test-buyer@example.com";
export const TEST_PAYMENT_COOKIE = "cl_flw_tx_ref";
export const TEST_PAYMENT_COOKIE_MAX_AGE = 60 * 30;

const FLW_API_BASE = "https://api.flutterwave.com/v3";
const HMAC_DOMAIN_PREFIX = "careerlift-flw-tx-ref:";

export type FetchLike = typeof fetch;

export interface StartPaymentResult {
  txRef: string;
  planId: PaymentPlanId;
  amount: number;
  currency: "NGN";
  link: string;
}

export interface VerifyPaymentInput {
  transactionId: string;
  expectedTxRef: string;
  expectedAmount?: number;
  expectedCurrency?: string;
  fetchFn?: FetchLike;
}

export interface VerifyPaymentResult {
  confirmed: boolean;
  reason: string;
  amount?: number;
  currency?: string;
}

export interface SignedCheckoutCookie {
  txRef: string;
  planId: PaymentPlanId;
}

export function isPaymentsTestModeEnabled(): boolean {
  return process.env.PAYMENTS_TEST_MODE === "true";
}

export function readTestSecretKey(override?: string): string {
  const key = (override ?? process.env.FLW_SECRET_KEY ?? "").trim();
  if (!key) {
    throw new Error("FLW_SECRET_KEY is not configured.");
  }
  if (!key.startsWith("FLWSECK_TEST")) {
    throw new Error("Live payment keys are blocked. Use a FLWSECK_TEST key only.");
  }
  return key;
}

function hmacKey(secretKey: string): string {
  return `${HMAC_DOMAIN_PREFIX}${secretKey}`;
}

function computeSignature(payload: string, secretKey: string): string {
  return createHmac("sha256", hmacKey(secretKey)).update(payload).digest("hex");
}

function safeHexEqual(receivedHex: string, expectedHex: string): boolean {
  if (receivedHex.length !== expectedHex.length) return false;
  try {
    const received = Buffer.from(receivedHex, "hex");
    const expected = Buffer.from(expectedHex, "hex");
    if (received.length !== expected.length) return false;
    return timingSafeEqual(received, expected);
  } catch {
    return false;
  }
}

export function signTxRefCookie(
  txRef: string,
  secretKey: string,
  planId: PaymentPlanId = "starter",
): string {
  const payload = `${txRef}:${planId}`;
  return `${payload}.${computeSignature(payload, secretKey)}`;
}

export function verifyTxRefCookieData(
  cookieValue: string | undefined,
  secretKey: string,
): SignedCheckoutCookie | null {
  if (!cookieValue) return null;
  const dotIndex = cookieValue.lastIndexOf(".");
  if (dotIndex <= 0) return null;
  const payload = cookieValue.slice(0, dotIndex);
  const receivedHex = cookieValue.slice(dotIndex + 1);
  if (!safeHexEqual(receivedHex, computeSignature(payload, secretKey))) return null;

  const colonIndex = payload.lastIndexOf(":");
  if (colonIndex <= 0) return null;
  const txRef = payload.slice(0, colonIndex);
  const plan = getPaymentPlan(payload.slice(colonIndex + 1));
  if (!txRef || !plan) return null;
  return { txRef, planId: plan.id };
}

export function verifyTxRefCookie(
  cookieValue: string | undefined,
  secretKey: string,
): string | null {
  return verifyTxRefCookieData(cookieValue, secretKey)?.txRef ?? null;
}

function isValidFlutterwaveLink(link: unknown): link is string {
  if (typeof link !== "string") return false;
  try {
    return new URL(link).protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Starts a server-priced Flutterwave test payment for the chosen plan.
 * Never accepts amount, currency, or customer email from the browser.
 */
export async function startTestPayment(input: {
  appUrl: string;
  planId?: PaymentPlanId;
  fetchFn?: FetchLike;
  secretKey?: string;
}): Promise<StartPaymentResult> {
  const secretKey = readTestSecretKey(input.secretKey);
  const plan = getPaymentPlan(input.planId ?? "starter");
  if (!plan) {
    throw new Error("Invalid payment plan.");
  }
  const txRef = `cl-test-${randomUUID()}`;
  const fetcher = input.fetchFn ?? fetch;

  const response = await fetcher(`${FLW_API_BASE}/payments`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      tx_ref: txRef,
      amount: plan.amount,
      currency: plan.currency,
      redirect_url: `${input.appUrl}/test-payment`,
      customer: { email: TEST_PAYMENT_EMAIL },
      meta: { planId: plan.id },
      customizations: { title: `CareerLift ${plan.name} (Test)` },
    }),
  });

  if (!response.ok) {
    throw new Error("Flutterwave could not start the test payment.");
  }
  const payload = (await response.json()) as { status?: string; data?: { link?: unknown } };
  const link = payload.data?.link;
  if (payload.status !== "success" || !isValidFlutterwaveLink(link)) {
    throw new Error("Flutterwave did not return a valid payment link.");
  }
  return { txRef, planId: plan.id, amount: plan.amount, currency: plan.currency, link };
}

interface FlwVerifyData {
  status?: string;
  amount?: number;
  currency?: string;
  tx_ref?: string;
}

function evaluateVerificationData(
  data: FlwVerifyData | undefined,
  expected: { txRef: string; amount: number; currency: string },
): VerifyPaymentResult {
  if (!data || data.status !== "successful") {
    return { confirmed: false, reason: "Transaction was not successful." };
  }
  if (data.amount !== expected.amount) {
    return { confirmed: false, reason: "Payment amount did not match." };
  }
  if (data.currency !== expected.currency) {
    return { confirmed: false, reason: "Payment currency did not match." };
  }
  if (data.tx_ref !== expected.txRef) {
    return { confirmed: false, reason: "Payment reference did not match." };
  }
  return { confirmed: true, reason: "verified", amount: data.amount, currency: data.currency };
}

/**
 * Verifies a returning Flutterwave transaction server-side against the expected plan price.
 */
export async function verifyTestPayment(
  input: VerifyPaymentInput,
  secretKeyOverride?: string,
): Promise<VerifyPaymentResult> {
  const secretKey = readTestSecretKey(secretKeyOverride);
  const safeId = input.transactionId.trim();
  if (!/^\d+$/.test(safeId)) {
    return { confirmed: false, reason: "Invalid transaction ID." };
  }
  const fetcher = input.fetchFn ?? fetch;
  const response = await fetcher(`${FLW_API_BASE}/transactions/${safeId}/verify`, {
    method: "GET",
    headers: { Authorization: `Bearer ${secretKey}` },
    cache: "no-store",
  });
  if (!response.ok) {
    return { confirmed: false, reason: "Could not verify transaction." };
  }
  const payload = (await response.json()) as { status?: string; data?: FlwVerifyData };
  if (payload.status !== "success") {
    return { confirmed: false, reason: "Verification request failed." };
  }
  return evaluateVerificationData(payload.data, {
    txRef: input.expectedTxRef,
    amount: input.expectedAmount ?? TEST_PAYMENT_AMOUNT,
    currency: input.expectedCurrency ?? TEST_PAYMENT_CURRENCY,
  });
}
