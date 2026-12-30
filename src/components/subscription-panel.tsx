"use client";

import { useCallback, useEffect, useState } from "react";

interface SubscriptionView {
  isPaid: boolean;
  planName: string;
  status: string;
  autoRenew: boolean;
  inGracePeriod: boolean;
  currentPeriodEnd: string | null;
  gracePeriodEndsAt: string | null;
  remainingDays?: number;
  unusedValueLabel?: string;
}

function formatDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function SubscriptionMeta({ sub }: { sub: SubscriptionView }) {
  if (sub.inGracePeriod && sub.gracePeriodEndsAt) {
    return (
      <p className="text-xs text-foreground opacity-80">
        Grace period active. Ends on {formatDate(sub.gracePeriodEndsAt)}.
      </p>
    );
  }
  if (sub.status === "cancelled" && sub.currentPeriodEnd) {
    return (
      <p className="text-xs text-foreground opacity-80">
        Auto-renewal is off. Your plan ends on {formatDate(sub.currentPeriodEnd)}
        {sub.unusedValueLabel ? ` (${sub.unusedValueLabel} remaining value).` : "."}
      </p>
    );
  }
  if (sub.isPaid && sub.currentPeriodEnd) {
    return (
      <p className="text-xs text-foreground opacity-70">
        Renews on {formatDate(sub.currentPeriodEnd)}.
      </p>
    );
  }
  return null;
}

function useSubscriptionState() {
  const [sub, setSub] = useState<SubscriptionView | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/subscription", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { subscription?: SubscriptionView };
      setSub(data.subscription ?? null);
    } catch {
      // Leave panel hidden if subscription fetch fails.
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const cancel = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/subscription/cancel", { method: "POST" });
      if (!res.ok) return;
      const data = (await res.json()) as { subscription?: SubscriptionView };
      if (data.subscription) setSub(data.subscription);
    } finally {
      setBusy(false);
    }
  };

  return { sub, busy, cancel };
}

export function SubscriptionPanel() {
  const { sub, busy, cancel } = useSubscriptionState();
  if (!sub) return null;
  return (
    <div className="space-y-1.5 rounded-token-sm border border-border p-2.5">
      <p className="text-xs font-semibold text-foreground">Plan: {sub.planName}</p>
      <SubscriptionMeta sub={sub} />
      {sub.isPaid && sub.autoRenew ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => void cancel()}
          className="focus-ring cursor-pointer text-xs font-medium text-foreground underline underline-offset-4 disabled:opacity-60"
        >
          {busy ? "Cancelling..." : "Cancel plan"}
        </button>
      ) : null}
    </div>
  );
}
