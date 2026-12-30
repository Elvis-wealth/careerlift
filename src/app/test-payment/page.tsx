import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PaymentPlanPicker } from "@/components/test-payment-button";
import type { PublicPaymentPlan } from "@/lib/payment-plan-types";
import { getServerSession } from "@/server/auth/session";
import { getDb } from "@/server/data/db";
import {
  isPaymentsTestModeEnabled,
  readTestSecretKey,
  TEST_PAYMENT_COOKIE,
  verifyTestPayment,
  verifyTxRefCookieData,
} from "@/server/payments/flutterwave-test";
import {
  getPaymentPlan,
  getPublicPaymentPlans,
  type ServerPaymentPlan,
} from "@/server/payments/plans";
import { calculateProrationQuote, formatMinorCurrency } from "@/server/payments/proration";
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

async function buildQuotedPlans(): Promise<PublicPaymentPlan[]> {
  const session = await getServerSession();
  const currentSub = session
    ? await getDb().subscription.findUnique({ where: { userId: session.userId } })
    : null;
  return getPublicPaymentPlans().map((plan) => {
    const quote = calculateProrationQuote({
      currentSubscription: currentSub,
      targetPlanId: plan.id,
    });
    const labelMap = {
      new: `Choose ${plan.name}`,
      upgrade: `Upgrade to ${plan.name} (${quote.chargeLabel})`,
      downgrade: `Downgrade to ${plan.name}`,
      same_plan: "Current plan",
    };
    return {
      ...plan,
      actionKind: quote.action,
      actionLabel: labelMap[quote.action],
      quoteSummary: quote.action === "new" ? undefined : quote.summary,
    };
  });
}

async function verifyAndRecordReturn(
  txRef: string,
  transactionId: string,
  plan: ServerPaymentPlan,
): Promise<ReturnState> {
  const prisma = getDb();
  const pending = await prisma.payment.findUnique({ where: { txRef } });
  const expectedAmountMinor = pending?.amount ?? plan.amountMinor;
  const verification = await verifyTestPayment(
    { transactionId, expectedTxRef: txRef, expectedAmountMinor, expectedCurrency: plan.currency },
    readTestSecretKey(),
  );
  if (!verification.confirmed) {
    await appendPaymentLog(prisma, {
      paymentId: pending?.id ?? null,
      txRef,
      transactionId,
      event: "return_unverified",
      status: "failed",
      source: "return",
      amount: expectedAmountMinor,
      currency: plan.currency,
      message: verification.reason,
    });
    return { confirmed: false };
  }
  await recordVerifiedPayment(
    prisma,
    { txRef, transactionId, planId: plan.id, amount: expectedAmountMinor, currency: plan.currency },
    "return",
  );
  return {
    confirmed: true,
    planName: plan.name,
    priceLabel: formatMinorCurrency(expectedAmountMinor, plan.currency),
    txRef,
  };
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
  if (params.status !== undefined || params.transaction_id !== undefined) {
    return (
      <PaymentResultCard result={await resolveReturnState(params.status, params.transaction_id)} />
    );
  }
  const plans = await buildQuotedPlans();
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-4 py-12">
      <div className="mb-8 space-y-2 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Upgrade your plan</h1>
        <p className="text-sm text-foreground opacity-80">
          Choose a plan below. Upgrades automatically credit unused time. Test mode only.
        </p>
      </div>
      <PaymentPlanPicker plans={plans} />
    </main>
  );
}
