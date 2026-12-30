import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma";
import { getPaymentPlan, GRACE_PERIOD_MS } from "@/server/payments/plans";

export type SubscriptionStatus = "free" | "active" | "cancelled" | "refunded" | "expired";
export type PartialRefundAction = "downgrade" | "revoke";

export interface SubscriptionLike {
  planId: string;
  status: string;
  autoRenew: boolean;
  currentPeriodEnd: Date;
}

export interface UserEntitlement {
  isPaid: boolean;
  planId: string | null;
  planName: string;
  status: SubscriptionStatus;
  autoRenew: boolean;
  inGracePeriod: boolean;
  currentPeriodEnd: string | null;
  gracePeriodEndsAt: string | null;
}

const FREE_ENTITLEMENT: UserEntitlement = {
  isPaid: false,
  planId: null,
  planName: "Free",
  status: "free",
  autoRenew: false,
  inGracePeriod: false,
  currentPeriodEnd: null,
  gracePeriodEndsAt: null,
};

/**
 * Pure entitlement check including the 2-day grace period after expiration.
 * Cancelled plans retain access until currentPeriodEnd (+ grace period).
 */
export function evaluateSubscriptionAccess(
  subscription: SubscriptionLike | null,
  now = new Date(),
): UserEntitlement {
  if (!subscription) return FREE_ENTITLEMENT;
  const planName = getPaymentPlan(subscription.planId)?.name ?? "Paid";
  const periodEndMs = subscription.currentPeriodEnd.getTime();
  const graceEndMs = periodEndMs + GRACE_PERIOD_MS;
  const isRefunded = subscription.status === "refunded";
  const activeOrCancelled = subscription.status === "active" || subscription.status === "cancelled";
  const withinGrace = !isRefunded && activeOrCancelled && now.getTime() <= graceEndMs;
  const inGracePeriod = withinGrace && now.getTime() > periodEndMs;

  if (!withinGrace) {
    return {
      isPaid: false,
      planId: null,
      planName: "Free",
      status: isRefunded ? "refunded" : "expired",
      autoRenew: false,
      inGracePeriod: false,
      currentPeriodEnd: subscription.currentPeriodEnd.toISOString(),
      gracePeriodEndsAt: new Date(graceEndMs).toISOString(),
    };
  }

  return {
    isPaid: true,
    planId: subscription.planId,
    planName,
    status: subscription.status === "cancelled" ? "cancelled" : "active",
    autoRenew: subscription.autoRenew,
    inGracePeriod,
    currentPeriodEnd: subscription.currentPeriodEnd.toISOString(),
    gracePeriodEndsAt: new Date(graceEndMs).toISOString(),
  };
}

export async function getUserEntitlement(
  prisma: PrismaClient,
  userId: string,
  now = new Date(),
): Promise<UserEntitlement> {
  const subscription = await prisma.subscription.findUnique({ where: { userId } });
  return evaluateSubscriptionAccess(subscription, now);
}

export async function activateSubscription(
  prisma: PrismaClient,
  input: { userId: string; planId: string; now?: Date },
): Promise<UserEntitlement> {
  const now = input.now ?? new Date();
  const durationDays = getPaymentPlan(input.planId)?.durationDays ?? 30;
  const currentPeriodEnd = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);

  const saved = await prisma.subscription.upsert({
    where: { userId: input.userId },
    update: {
      planId: input.planId,
      status: "active",
      autoRenew: true,
      currentPeriodEnd,
      cancelledAt: null,
    },
    create: {
      id: randomUUID(),
      userId: input.userId,
      planId: input.planId,
      status: "active",
      autoRenew: true,
      currentPeriodEnd,
    },
  });
  return evaluateSubscriptionAccess(saved, now);
}

/**
 * Disables automatic renewal while preserving access until currentPeriodEnd.
 */
export async function cancelUserSubscription(
  prisma: PrismaClient,
  userId: string,
  now = new Date(),
): Promise<UserEntitlement | null> {
  const existing = await prisma.subscription.findUnique({ where: { userId } });
  if (!existing) return null;
  const updated = await prisma.subscription.update({
    where: { userId },
    data: { autoRenew: false, status: "cancelled", cancelledAt: now },
  });
  return evaluateSubscriptionAccess(updated, now);
}
