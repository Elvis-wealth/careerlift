import type { PublicPaymentPlan, SupportedCurrency } from "@/lib/payment-plan-types";

const SUBUNIT_MULTIPLIER: Record<SupportedCurrency, number> = {
  NGN: 100, // 1 Naira = 100 kobo
  USD: 100, // 1 Dollar = 100 cents
};

export const GRACE_PERIOD_DAYS = 2;
export const GRACE_PERIOD_MS = GRACE_PERIOD_DAYS * 24 * 60 * 60 * 1000;

export interface ServerPaymentPlan extends PublicPaymentPlan {
  /** Authoritative price stored in smallest currency unit (kobo for NGN, cents for USD). */
  amountMinor: number;
  currency: SupportedCurrency;
  durationDays: number;
}

export function toSmallestUnit(majorAmount: number, currency: SupportedCurrency = "NGN"): number {
  return Math.round(majorAmount * SUBUNIT_MULTIPLIER[currency]);
}

export function fromSmallestUnit(minorAmount: number, currency: SupportedCurrency = "NGN"): number {
  return minorAmount / SUBUNIT_MULTIPLIER[currency];
}

/**
 * Single server-only source of truth for payment prices (test mode only).
 * Never import this file from browser/client components.
 */
export const PAYMENT_PLANS: readonly ServerPaymentPlan[] = [
  {
    id: "starter",
    name: "Starter",
    amountMinor: 200_000,
    currency: "NGN",
    durationDays: 30,
    priceLabel: "₦2,000",
    periodLabel: "1 month (test)",
    description: "Good for a single application push.",
    features: ["CV review suggestions", "Job-matched cover letters", "Automatic coaching depth"],
  },
  {
    id: "pro",
    name: "Pro",
    amountMinor: 500_000,
    currency: "NGN",
    durationDays: 90,
    priceLabel: "₦5,000",
    periodLabel: "3 months (test)",
    description: "Best for active graduate job hunting.",
    recommended: true,
    features: ["Everything in Starter", "Priority deep coaching", "Tailored advert matching"],
  },
  {
    id: "annual",
    name: "Graduate Pass",
    amountMinor: 1_500_000,
    currency: "NGN",
    durationDays: 365,
    priceLabel: "₦15,000",
    periodLabel: "12 months (test)",
    description: "Full-year support from NYSC to first role.",
    features: ["Everything in Pro", "Year-round CV updates", "Unlimited practice drafts"],
  },
];

export function getPaymentPlan(planId: string | undefined | null): ServerPaymentPlan | null {
  if (!planId) return null;
  return PAYMENT_PLANS.find((plan) => plan.id === planId) ?? null;
}

/**
 * Returns display-only plan details for the UI without exposing numeric billing amounts.
 */
export function getPublicPaymentPlans(): PublicPaymentPlan[] {
  return PAYMENT_PLANS.map((plan) => ({
    id: plan.id,
    name: plan.name,
    priceLabel: plan.priceLabel,
    periodLabel: plan.periodLabel,
    description: plan.description,
    recommended: plan.recommended,
    features: plan.features,
  }));
}
