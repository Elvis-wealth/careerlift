export type PaymentPlanId = "starter" | "pro" | "annual";
export type SupportedCurrency = "NGN" | "USD";

const SUBUNIT_MULTIPLIER: Record<SupportedCurrency, number> = {
  NGN: 100, // 1 Naira = 100 kobo
  USD: 100, // 1 Dollar = 100 cents
};

export interface PaymentPlan {
  id: PaymentPlanId;
  name: string;
  /** Stored in smallest currency unit (e.g. kobo for NGN, cents for USD). */
  amountMinor: number;
  currency: SupportedCurrency;
  priceLabel: string;
  periodLabel: string;
  description: string;
  recommended?: boolean;
  features: readonly string[];
}

export function toSmallestUnit(majorAmount: number, currency: SupportedCurrency = "NGN"): number {
  return Math.round(majorAmount * SUBUNIT_MULTIPLIER[currency]);
}

export function fromSmallestUnit(minorAmount: number, currency: SupportedCurrency = "NGN"): number {
  return minorAmount / SUBUNIT_MULTIPLIER[currency];
}

/**
 * Server-authoritative payment plans (test mode only).
 * Prices are stored in smallest units (kobo); convert only at the provider API boundary.
 */
export const PAYMENT_PLANS: readonly PaymentPlan[] = [
  {
    id: "starter",
    name: "Starter",
    amountMinor: 200_000,
    currency: "NGN",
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
    priceLabel: "₦15,000",
    periodLabel: "12 months (test)",
    description: "Full-year support from NYSC to first role.",
    features: ["Everything in Pro", "Year-round CV updates", "Unlimited practice drafts"],
  },
];

export function getPaymentPlan(planId: string | undefined | null): PaymentPlan | null {
  if (!planId) return null;
  return PAYMENT_PLANS.find((plan) => plan.id === planId) ?? null;
}
