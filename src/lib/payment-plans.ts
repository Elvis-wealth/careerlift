export type PaymentPlanId = "starter" | "pro" | "annual";

export interface PaymentPlan {
  id: PaymentPlanId;
  name: string;
  amount: number;
  currency: "NGN";
  priceLabel: string;
  periodLabel: string;
  description: string;
  recommended?: boolean;
  features: readonly string[];
}

/**
 * Server-authoritative payment plans (test mode only).
 * Always look up amount and currency from this list on the server.
 */
export const PAYMENT_PLANS: readonly PaymentPlan[] = [
  {
    id: "starter",
    name: "Starter",
    amount: 2000,
    currency: "NGN",
    priceLabel: "₦2,000",
    periodLabel: "1 month (test)",
    description: "Good for a single application push.",
    features: ["CV review suggestions", "Job-matched cover letters", "Automatic coaching depth"],
  },
  {
    id: "pro",
    name: "Pro",
    amount: 5000,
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
    amount: 15000,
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
