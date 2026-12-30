import { describe, expect, it } from "vitest";
import { calculateCancelProration, calculateProrationQuote } from "@/server/payments/proration";

const DAY_MS = 24 * 60 * 60 * 1000;

describe("payment proration", () => {
  it("charges full price for users with no active plan", () => {
    const quote = calculateProrationQuote({
      currentSubscription: null,
      targetPlanId: "pro",
    });
    expect(quote.action).toBe("new");
    expect(quote.creditMinor).toBe(0);
    expect(quote.chargeMinor).toBe(500_000);
  });

  it("credits unused Starter value when upgrading halfway through the period", () => {
    const now = new Date("2026-12-15T00:00:00Z");
    const periodEnd = new Date(now.getTime() + 15 * DAY_MS);

    const quote = calculateProrationQuote({
      currentSubscription: { planId: "starter", status: "active", currentPeriodEnd: periodEnd },
      targetPlanId: "pro",
      now,
    });

    expect(quote.action).toBe("upgrade");
    expect(quote.remainingDays).toBe(15);
    expect(quote.creditMinor).toBe(100_000);
    expect(quote.chargeMinor).toBe(400_000);
  });

  it("charges 0 on downgrade and marks same plan", () => {
    const now = new Date("2026-12-15T00:00:00Z");
    const periodEnd = new Date(now.getTime() + 30 * DAY_MS);
    const sub = { planId: "pro", status: "active", currentPeriodEnd: periodEnd };

    const downgrade = calculateProrationQuote({
      currentSubscription: sub,
      targetPlanId: "starter",
      now,
    });
    expect(downgrade.action).toBe("downgrade");
    expect(downgrade.chargeMinor).toBe(0);

    const same = calculateProrationQuote({
      currentSubscription: sub,
      targetPlanId: "pro",
      now,
    });
    expect(same.action).toBe("same_plan");
    expect(same.chargeMinor).toBe(0);
  });

  it("computes remaining days and unused value for cancellation", () => {
    const now = new Date("2026-12-01T00:00:00Z");
    const periodEnd = new Date(now.getTime() + 10 * DAY_MS);

    const summary = calculateCancelProration(
      { planId: "starter", status: "active", currentPeriodEnd: periodEnd },
      now,
    );
    expect(summary.remainingDays).toBe(10);
    expect(summary.unusedValueMinor).toBe(66_667);
  });

  it("treats plans expired past the 2-day grace period as new buyers", () => {
    const now = new Date("2026-12-20T00:00:00Z");
    const expiredEnd = new Date(now.getTime() - 5 * DAY_MS);

    const quote = calculateProrationQuote({
      currentSubscription: { planId: "pro", status: "active", currentPeriodEnd: expiredEnd },
      targetPlanId: "pro",
      now,
    });
    expect(quote.action).toBe("new");
    expect(quote.creditMinor).toBe(0);
    expect(quote.chargeMinor).toBe(500_000);
  });
});
