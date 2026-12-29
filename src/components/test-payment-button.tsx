"use client";

import { AlertTriangle, Check } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/button";
import { PAYMENT_PLANS, type PaymentPlan, type PaymentPlanId } from "@/lib/payment-plans";

async function requestPlanPaymentLink(
  planId: PaymentPlanId,
): Promise<{ link?: string; error?: string }> {
  const response = await fetch("/api/test-payment/start", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ planId }),
  });
  const data = (await response.json().catch(() => ({}))) as { link?: string; message?: string };
  if (!response.ok || !data.link) {
    return { error: data.message ?? "Could not start the test payment." };
  }
  return { link: data.link };
}

function PlanCardBody({ plan }: { plan: PaymentPlan }) {
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-foreground">{plan.name}</h2>
          <p className="mt-1 text-xs text-foreground opacity-70">{plan.description}</p>
        </div>
        {plan.recommended ? (
          <span className="rounded-token-sm bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
            Popular
          </span>
        ) : null}
      </div>
      <div>
        <p className="text-2xl font-bold tracking-tight text-foreground">{plan.priceLabel}</p>
        <p className="text-xs text-foreground opacity-70">{plan.periodLabel}</p>
      </div>
      <ul className="space-y-2 text-sm text-foreground">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-2">
            <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>{feature}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function usePlanCheckout() {
  const [loadingPlan, setLoadingPlan] = useState<PaymentPlanId | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectPlan = async (planId: PaymentPlanId) => {
    if (loadingPlan) return;
    setLoadingPlan(planId);
    setError(null);
    try {
      const result = await requestPlanPaymentLink(planId);
      if (!result.link) {
        setError(result.error ?? "Could not start the test payment.");
        setLoadingPlan(null);
        return;
      }
      window.location.assign(result.link);
    } catch {
      setError("Network error. Check your connection and try again.");
      setLoadingPlan(null);
    }
  };

  return { loadingPlan, error, selectPlan };
}

export function PaymentPlanPicker() {
  const { loadingPlan, error, selectPlan } = usePlanCheckout();
  return (
    <div className="w-full space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        {PAYMENT_PLANS.map((plan) => (
          <article
            key={plan.id}
            className={`flex flex-col justify-between rounded-token-md border bg-background p-6 ${plan.recommended ? "border-primary" : "border-border"}`}
          >
            <PlanCardBody plan={plan} />
            <Button
              type="button"
              variant={plan.recommended ? "primary" : "secondary"}
              disabled={loadingPlan !== null}
              onClick={() => void selectPlan(plan.id)}
              className="mt-6 w-full"
            >
              {loadingPlan === plan.id ? "Redirecting..." : `Choose ${plan.name}`}
            </Button>
          </article>
        ))}
      </div>
      {error ? (
        <p
          role="alert"
          className="flex items-center justify-center gap-1.5 text-sm text-foreground"
        >
          <AlertTriangle aria-hidden="true" className="size-4 shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
