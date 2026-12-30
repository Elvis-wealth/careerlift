export type PaymentPlanId = "starter" | "pro" | "annual";
export type SupportedCurrency = "NGN" | "USD";

/**
 * Display-only plan shape passed from Server Components to Client Components.
 * Numeric billing amounts (amountMinor) stay strictly in src/server/payments/plans.ts.
 */
export interface PublicPaymentPlan {
  id: PaymentPlanId;
  name: string;
  priceLabel: string;
  periodLabel: string;
  description: string;
  recommended?: boolean;
  features: readonly string[];
  actionKind?: "new" | "upgrade" | "downgrade" | "same_plan";
  actionLabel?: string;
  quoteSummary?: string;
}
