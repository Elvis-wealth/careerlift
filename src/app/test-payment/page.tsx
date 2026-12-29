import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PaymentPlanPicker } from "@/components/test-payment-button";
import { getPaymentPlan, type PaymentPlan } from "@/lib/payment-plans";
import { getDb } from "@/server/data/db";
import {
  isPaymentsTestModeEnabled,
  readTestSecretKey,
  TEST_PAYMENT_COOKIE,
  verifyTestPayment,
  verifyTxRefCookieData,
} from "@/server/payments/flutterwave-test";
import { appendPaymentLog, recordVerifiedPayment } from "@/server/payments/record-payment";

export const dynamic = "force-dynamic";

interface TestPaymentPageProps {
  searchParams: Promise<{ status?: string; transaction_id?: string }>;
}

interface ReturnState {
  confirmed: boolean;
  planName?: string;
  priceLabel?: string;
  txRef?: string;
  keyError?: string;
}

async function verifyAndRecordReturn(
  txRef: string,
  transactionId: string,
  plan: PaymentPlan,
): Promise<ReturnState> {
  const secretKey = readTestSecretKey();
  const verification = await verifyTestPayment(
    {
      transactionId,
      expectedTxRef: txRef,
      expectedAmountMinor: plan.amountMinor,
      expectedCurrency: plan.currency,
    },
    secretKey,
  );
  const prisma = getDb();
  if (!verification.confirmed) {
    await appendPaymentLog(prisma, {
      txRef,
      transactionId,
      event: "return_unverified",
      status: "failed",
      source: "return",
      amount: plan.amountMinor,
      currency: plan.currency,
      message: verification.reason,
    });
    return { confirmed: false };
  }
  await recordVerifiedPayment(
    prisma,
    { txRef, transactionId, planId: plan.id, amount: plan.amountMinor, currency: plan.currency },
    "return",
  );
  return { confirmed: true, planName: plan.name, priceLabel: plan.priceLabel, txRef };
}

async function resolveReturnState(
  status: string | undefined,
  transactionId: string | undefined,
): Promise<ReturnState> {
  if (status === "cancelled" || !transactionId) return { confirmed: false };
  let secretKey: string;
  try {
    secretKey = readTestSecretKey();
  } catch (error) {
    return {
      confirmed: false,
      keyError: error instanceof Error ? error.message : "Payment test key is invalid.",
    };
  }
  const cookieStore = await cookies();
  const cookieData = verifyTxRefCookieData(cookieStore.get(TEST_PAYMENT_COOKIE)?.value, secretKey);
  const plan = getPaymentPlan(cookieData?.planId);
  if (!cookieData || !plan) return { confirmed: false };
  return verifyAndRecordReturn(cookieData.txRef, transactionId, plan);
}

function PaymentResultCard({ result }: { result: ReturnState }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-4 text-center">
      <div className="w-full space-y-4 rounded-token-md border border-border p-6">
        {result.confirmed ? (
          <CheckCircle2 aria-hidden="true" className="mx-auto size-8 text-foreground" />
        ) : (
          <AlertTriangle aria-hidden="true" className="mx-auto size-8 text-foreground" />
        )}
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {result.confirmed ? "Test payment worked" : "Payment not confirmed"}
        </h1>
        {result.confirmed ? (
          <div className="space-y-1 text-sm text-foreground opacity-80">
            <p>
              Plan: <strong className="font-semibold">{result.planName}</strong> (
              {result.priceLabel})
            </p>
            <p className="break-all text-xs">Ref: {result.txRef}</p>
          </div>
        ) : null}
        {result.keyError ? (
          <p role="alert" className="text-sm text-foreground">
            {result.keyError}
          </p>
        ) : null}
        <Link
          href={result.confirmed ? "/home" : "/test-payment"}
          className="focus-ring inline-flex min-h-11 w-full items-center justify-center rounded-token-md border border-primary bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-background hover:text-foreground hover:border-border"
        >
          {result.confirmed ? "Go to dashboard" : "Try again"}
        </Link>
      </div>
    </main>
  );
}

export default async function TestPaymentPage({ searchParams }: TestPaymentPageProps) {
  if (!isPaymentsTestModeEnabled()) notFound();
  const params = await searchParams;
  const isReturning = params.status !== undefined || params.transaction_id !== undefined;
  if (isReturning) {
    return (
      <PaymentResultCard result={await resolveReturnState(params.status, params.transaction_id)} />
    );
  }
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-4 py-12">
      <div className="mb-8 space-y-2 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Upgrade your plan</h1>
        <p className="text-sm text-foreground opacity-80">
          Choose a plan below. Flutterwave test mode is active — no real card is charged.
        </p>
      </div>
      <PaymentPlanPicker />
    </main>
  );
}
