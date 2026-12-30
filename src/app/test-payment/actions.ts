"use server";

import { cookies, headers } from "next/headers";
import { z } from "zod";
import type { PaymentPlanId } from "@/lib/payment-plan-types";
import { getServerSession } from "@/server/auth/session";
import { getDb } from "@/server/data/db";
import {
  isPaymentsTestModeEnabled,
  readTestSecretKey,
  signTxRefCookie,
  startTestPayment,
  TEST_PAYMENT_COOKIE,
  TEST_PAYMENT_COOKIE_MAX_AGE,
} from "@/server/payments/flutterwave-test";
import { getPaymentPlan } from "@/server/payments/plans";
import { calculateProrationQuote, type ProrationQuote } from "@/server/payments/proration";
import { createPendingPayment } from "@/server/payments/record-payment";

const checkoutInputSchema = z.object({
  planId: z.enum(["starter", "pro", "annual"]),
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
});

export interface CheckoutActionResult {
  link?: string;
  notice?: string;
  error?: string;
}

async function resolveAppUrl(): Promise<string> {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  const headerStore = await headers();
  const host = headerStore.get("host") ?? "localhost:3000";
  const proto = headerStore.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

async function handleDowngrade(
  userId: string,
  quote: ProrationQuote,
): Promise<CheckoutActionResult> {
  await getDb().subscription.update({
    where: { userId },
    data: { planId: quote.targetPlan.id },
  });
  return { notice: quote.summary };
}

async function performCheckout(
  input: { quote: ProrationQuote; userId: string | null; idempotencyKey?: string },
  secretKey: string,
): Promise<CheckoutActionResult> {
  const { quote, userId, idempotencyKey } = input;
  const started = await startTestPayment({
    appUrl: await resolveAppUrl(),
    planId: quote.targetPlan.id,
    amountMinorOverride: quote.chargeMinor,
    idempotencyKey,
    secretKey,
  });
  await createPendingPayment(getDb(), {
    txRef: started.txRef,
    userId,
    planId: quote.targetPlan.id,
    amount: quote.chargeMinor,
    currency: quote.targetPlan.currency,
  });
  const cookieStore = await cookies();
  cookieStore.set(
    TEST_PAYMENT_COOKIE,
    signTxRefCookie(started.txRef, secretKey, quote.targetPlan.id),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/test-payment",
      maxAge: TEST_PAYMENT_COOKIE_MAX_AGE,
    },
  );
  return { link: started.link };
}

/**
 * Server Action that computes server-side proration (new, upgrade, downgrade, same plan),
 * stores the pending charge in smallest units (kobo), and returns the checkout link or notice.
 */
export async function startPlanCheckoutAction(
  rawPlanId: PaymentPlanId,
  idempotencyKey?: string,
): Promise<CheckoutActionResult> {
  if (!isPaymentsTestModeEnabled()) return { error: "Test payments are currently disabled." };
  const parsed = checkoutInputSchema.safeParse({ planId: rawPlanId, idempotencyKey });
  if (!parsed.success || !getPaymentPlan(parsed.data.planId)) {
    return { error: "Choose a valid payment plan." };
  }
  const session = await getServerSession();
  const currentSub = session
    ? await getDb().subscription.findUnique({ where: { userId: session.userId } })
    : null;
  const quote = calculateProrationQuote({
    currentSubscription: currentSub,
    targetPlanId: parsed.data.planId,
  });
  if (quote.action === "same_plan") return { error: quote.summary };
  if (quote.action === "downgrade" && session) return handleDowngrade(session.userId, quote);
  try {
    const secretKey = readTestSecretKey();
    return await performCheckout(
      { quote, userId: session?.userId ?? null, idempotencyKey: parsed.data.idempotencyKey },
      secretKey,
    );
  } catch (error) {
    return {
      error:
        error instanceof Error && error.message.includes("FLW")
          ? error.message
          : "Could not start the test payment right now. Please try again.",
    };
  }
}
