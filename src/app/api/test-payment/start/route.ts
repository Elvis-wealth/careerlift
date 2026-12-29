import { NextResponse } from "next/server";
import { z } from "zod";
import { getPaymentPlan, type PaymentPlan } from "@/lib/payment-plans";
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
import { createPendingPayment } from "@/server/payments/record-payment";

const startRequestSchema = z.object({
  planId: z.enum(["starter", "pro", "annual"]).default("starter"),
});

function hasValidOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const expected = process.env.APP_URL ?? new URL(request.url).origin;
  try {
    return new URL(origin).origin === new URL(expected).origin;
  } catch {
    return false;
  }
}

async function resolveSelectedPlan(request: Request): Promise<PaymentPlan | null> {
  const body = (await request.json().catch(() => ({}))) as unknown;
  const parsed = startRequestSchema.safeParse(body);
  return parsed.success ? getPaymentPlan(parsed.data.planId) : null;
}

async function initiateCheckout(
  request: Request,
  plan: PaymentPlan,
  secretKey: string,
): Promise<NextResponse> {
  const appUrl = (process.env.APP_URL ?? new URL(request.url).origin).replace(/\/$/, "");
  const started = await startTestPayment({ appUrl, planId: plan.id, secretKey });
  const session = await getServerSession();
  await createPendingPayment(getDb(), {
    txRef: started.txRef,
    userId: session?.userId ?? null,
    planId: plan.id,
    amount: plan.amountMinor,
    currency: plan.currency,
  });
  const response = NextResponse.json({ link: started.link }, { status: 200 });
  response.cookies.set(TEST_PAYMENT_COOKIE, signTxRefCookie(started.txRef, secretKey, plan.id), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/test-payment",
    maxAge: TEST_PAYMENT_COOKIE_MAX_AGE,
  });
  return response;
}

export async function POST(request: Request): Promise<NextResponse> {
  if (!isPaymentsTestModeEnabled()) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }
  if (!hasValidOrigin(request)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  let secretKey: string;
  try {
    secretKey = readTestSecretKey();
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Payment test key is not configured correctly.";
    return NextResponse.json({ message }, { status: 400 });
  }

  const plan = await resolveSelectedPlan(request);
  if (!plan) {
    return NextResponse.json({ message: "Choose a valid payment plan." }, { status: 400 });
  }

  try {
    return await initiateCheckout(request, plan, secretKey);
  } catch {
    return NextResponse.json(
      { message: "Could not start the test payment right now. Please try again." },
      { status: 502 },
    );
  }
}
