import { NextResponse } from "next/server";
import { z } from "zod";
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
import { getPaymentPlan, type ServerPaymentPlan } from "@/server/payments/plans";
import { createPendingPayment } from "@/server/payments/record-payment";

const startRequestSchema = z.object({
  planId: z.enum(["starter", "pro", "annual"]).default("starter"),
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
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

async function resolveCheckoutInput(
  request: Request,
): Promise<{ plan: ServerPaymentPlan; idempotencyKey?: string } | null> {
  const body = (await request.json().catch(() => ({}))) as unknown;
  const parsed = startRequestSchema.safeParse(body);
  if (!parsed.success) return null;
  const plan = getPaymentPlan(parsed.data.planId);
  return plan ? { plan, idempotencyKey: parsed.data.idempotencyKey } : null;
}

async function initiateCheckout(
  request: Request,
  input: { plan: ServerPaymentPlan; idempotencyKey?: string },
  secretKey: string,
): Promise<NextResponse> {
  const { plan, idempotencyKey } = input;
  const appUrl = (process.env.APP_URL ?? new URL(request.url).origin).replace(/\/$/, "");
  const started = await startTestPayment({ appUrl, planId: plan.id, idempotencyKey, secretKey });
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

  const checkoutInput = await resolveCheckoutInput(request);
  if (!checkoutInput) {
    return NextResponse.json({ message: "Choose a valid payment plan." }, { status: 400 });
  }

  try {
    return await initiateCheckout(request, checkoutInput, secretKey);
  } catch {
    return NextResponse.json(
      { message: "Could not start the test payment right now. Please try again." },
      { status: 502 },
    );
  }
}
