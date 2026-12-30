"use client";

import { AlertTriangle, Check } from "lucide-react";
import { useRef, useState } from "react";
import { startPlanCheckoutAction } from "@/app/test-payment/actions";
import { Button } from "@/components/button";
import type { PaymentPlanId, PublicPaymentPlan } from "@/lib/payment-plan-types";

function PlanCardBody({ plan }: { plan: PublicPaymentPlan }) {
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
        {plan.quoteSummary ? (
          <p className="mt-2 rounded-token-sm border border-border p-2 text-xs text-foreground">
            {plan.quoteSummary}
          </p>
        ) : null}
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
  const [notice, setNotice] = useState<string | null>(null);
  const attemptKeyRef = useRef<string | null>(null);

  const selectPlan = async (planId: PaymentPlanId) => {
    if (loadingPlan) return;
    if (!attemptKeyRef.current) attemptKeyRef.current = crypto.randomUUID();
    setLoadingPlan(planId);
    setError(null);
    setNotice(null);
    try {
      const result = await startPlanCheckoutAction(planId, attemptKeyRef.current);
      if (result.notice) {
        setNotice(result.notice);
        attemptKeyRef.current = null;
        setLoadingPlan(null);
        return;
      }
      if (!result.link) {
        setError(result.error ?? "Could not start the test payment.");
        attemptKeyRef.current = null;
        setLoadingPlan(null);
        return;
      }
      window.location.assign(result.link);
    } catch {
      setError("Network error. Check your connection and try again.");
      attemptKeyRef.current = null;
      setLoadingPlan(null);
    }
  };

  return { loadingPlan, error, notice, selectPlan };
}

function PlanCard({
  plan,
  loadingPlan,
  onSelect,
}: {
  plan: PublicPaymentPlan;
  loadingPlan: PaymentPlanId | null;
  onSelect: (id: PaymentPlanId) => void;
}) {
  const isCurrent = plan.actionKind === "same_plan";
  const borderClass = plan.recommended ? "border-primary" : "border-border";
  return (
    <article
      className={`flex flex-col justify-between rounded-token-md border bg-background p-6 ${borderClass}`}
    >
      <PlanCardBody plan={plan} />
      <Button
        type="button"
        variant={plan.recommended ? "primary" : "secondary"}
        disabled={loadingPlan !== null || isCurrent}
        onClick={() => onSelect(plan.id)}
        className="mt-6 w-full"
      >
        {loadingPlan === plan.id ? "Processing..." : (plan.actionLabel ?? `Choose ${plan.name}`)}
      </Button>
    </article>
  );
}

export function PaymentPlanPicker({ plans }: { plans: PublicPaymentPlan[] }) {
  const { loadingPlan, error, notice, selectPlan } = usePlanCheckout();
  return (
    <div className="w-full space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((plan) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            loadingPlan={loadingPlan}
            onSelect={(id) => void selectPlan(id)}
          />
        ))}
      </div>
      {notice ? (
        <p role="status" className="text-center text-sm text-foreground">
          {notice}
        </p>
      ) : null}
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
