import type { PaymentPlanId, SupportedCurrency } from "@/lib/payment-plan-types";
import {
  fromSmallestUnit,
  getPaymentPlan,
  GRACE_PERIOD_MS,
  type ServerPaymentPlan,
} from "@/server/payments/plans";

const DAY_MS = 24 * 60 * 60 * 1000;

export type ProrationAction = "new" | "upgrade" | "downgrade" | "same_plan";

export interface ProrationSubscriptionLike {
  planId: string;
  status: string;
  currentPeriodEnd: Date;
}

export interface ProrationQuote {
  action: ProrationAction;
  targetPlan: ServerPaymentPlan;
  currentPlanName: string | null;
  remainingDays: number;
  creditMinor: number;
  chargeMinor: number;
  creditLabel: string;
  chargeLabel: string;
  summary: string;
}

export interface CancelProrationSummary {
  remainingDays: number;
  unusedValueMinor: number;
  unusedValueLabel: string;
}

export function formatMinorCurrency(
  minorAmount: number,
  currency: SupportedCurrency = "NGN",
): string {
  const major = fromSmallestUnit(minorAmount, currency);
  const symbol = currency === "USD" ? "$" : "₦";
  return `${symbol}${major.toLocaleString("en-NG", { maximumFractionDigits: 2 })}`;
}

function getRemainingMs(subscription: ProrationSubscriptionLike | null, now: Date): number {
  if (!subscription) return 0;
  const activeOrCancelled = subscription.status === "active" || subscription.status === "cancelled";
  if (!activeOrCancelled) return 0;
  const endMs = subscription.currentPeriodEnd.getTime();
  if (now.getTime() > endMs + GRACE_PERIOD_MS) return 0;
  return Math.max(0, endMs - now.getTime());
}

function computeUnusedCreditMinor(currentPlan: ServerPaymentPlan, remainingMs: number): number {
  const totalMs = currentPlan.durationDays * DAY_MS;
  const ratio = Math.min(1, Math.max(0, remainingMs / totalMs));
  return Math.round(currentPlan.amountMinor * ratio);
}

export function calculateCancelProration(
  subscription: ProrationSubscriptionLike | null,
  now = new Date(),
): CancelProrationSummary {
  const currentPlan = getPaymentPlan(subscription?.planId);
  const remainingMs = getRemainingMs(subscription, now);
  if (!currentPlan || remainingMs <= 0) {
    return { remainingDays: 0, unusedValueMinor: 0, unusedValueLabel: formatMinorCurrency(0) };
  }
  const unusedValueMinor = computeUnusedCreditMinor(currentPlan, remainingMs);
  return {
    remainingDays: Math.ceil(remainingMs / DAY_MS),
    unusedValueMinor,
    unusedValueLabel: formatMinorCurrency(unusedValueMinor, currentPlan.currency),
  };
}

function buildNewPlanQuote(targetPlan: ServerPaymentPlan): ProrationQuote {
  const chargeLabel = formatMinorCurrency(targetPlan.amountMinor, targetPlan.currency);
  return {
    action: "new",
    targetPlan,
    currentPlanName: null,
    remainingDays: 0,
    creditMinor: 0,
    chargeMinor: targetPlan.amountMinor,
    creditLabel: formatMinorCurrency(0, targetPlan.currency),
    chargeLabel,
    summary: `Full price: ${chargeLabel}.`,
  };
}

function makeZeroChargeQuote(
  action: "same_plan" | "downgrade",
  base: Omit<ProrationQuote, "action" | "chargeMinor" | "chargeLabel" | "summary">,
  summary: string,
): ProrationQuote {
  return {
    ...base,
    action,
    chargeMinor: 0,
    chargeLabel: formatMinorCurrency(0, base.targetPlan.currency),
    summary,
  };
}

function buildPlanChangeQuote(
  currentPlan: ServerPaymentPlan,
  targetPlan: ServerPaymentPlan,
  remainingMs: number,
): ProrationQuote {
  const remainingDays = Math.ceil(remainingMs / DAY_MS);
  const creditMinor = computeUnusedCreditMinor(currentPlan, remainingMs);
  const creditLabel = formatMinorCurrency(creditMinor, currentPlan.currency);
  const base = {
    targetPlan,
    currentPlanName: currentPlan.name,
    remainingDays,
    creditMinor,
    creditLabel,
  };
  if (currentPlan.id === targetPlan.id) {
    return makeZeroChargeQuote("same_plan", base, "You are already on this plan.");
  }
  if (targetPlan.amountMinor > currentPlan.amountMinor) {
    const chargeMinor = Math.max(0, targetPlan.amountMinor - creditMinor);
    const chargeLabel = formatMinorCurrency(chargeMinor, targetPlan.currency);
    return {
      ...base,
      action: "upgrade",
      chargeMinor,
      chargeLabel,
      summary: `${creditLabel} unused credit applied (${remainingDays}d left). Pay ${chargeLabel} today.`,
    };
  }
  return makeZeroChargeQuote(
    "downgrade",
    base,
    `No charge today. Downgrade to ${targetPlan.name} keeps ${remainingDays}d remaining.`,
  );
}

/**
 * Pure server-side proration calculator in smallest currency units (kobo/cents).
 * Handles new buyers, upgrades (prorated credit), downgrades (₦0 today), and same-plan checks.
 */
export function calculateProrationQuote(input: {
  currentSubscription: ProrationSubscriptionLike | null;
  targetPlanId: PaymentPlanId;
  now?: Date;
}): ProrationQuote {
  const targetPlan = getPaymentPlan(input.targetPlanId);
  if (!targetPlan) throw new Error("Invalid payment plan.");
  const remainingMs = getRemainingMs(input.currentSubscription, input.now ?? new Date());
  const currentPlan = remainingMs > 0 ? getPaymentPlan(input.currentSubscription?.planId) : null;
  if (!currentPlan) return buildNewPlanQuote(targetPlan);
  return buildPlanChangeQuote(currentPlan, targetPlan, remainingMs);
}
