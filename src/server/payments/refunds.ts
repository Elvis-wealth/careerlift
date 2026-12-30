import type { PrismaClient } from "@/generated/prisma";
import type { PartialRefundAction } from "@/server/payments/entitlements";
import { appendPaymentLog } from "@/server/payments/record-payment";

export interface RefundInput {
  txRef: string;
  refundAmountMinor: number;
  partialAction?: PartialRefundAction;
  transactionId?: string;
  now?: Date;
}

export interface RefundResult {
  handled: boolean;
  paymentStatus?: "partially_refunded" | "refunded";
  subscriptionAction?: "none" | "downgraded" | "revoked";
}

async function applySubscriptionRefundEffect(
  prisma: PrismaClient,
  input: { userId: string; isFullOrRevoke: boolean; now: Date },
): Promise<"downgraded" | "revoked"> {
  const existingSub = await prisma.subscription.findUnique({ where: { userId: input.userId } });
  if (!existingSub) return "revoked";

  if (input.isFullOrRevoke) {
    await prisma.subscription.update({
      where: { userId: input.userId },
      data: {
        status: "refunded",
        autoRenew: false,
        currentPeriodEnd: input.now,
        cancelledAt: input.now,
      },
    });
    return "revoked";
  }

  await prisma.subscription.update({
    where: { userId: input.userId },
    data: { planId: "starter" },
  });
  return "downgraded";
}

/**
 * Processes a full or partial refund reported by a verified webhook.
 * - Full refund: marks payment "refunded" and cuts access off immediately.
 * - Partial refund: marks payment "partially_refunded" and downgrades or revokes based on partialAction.
 */
export async function applyRefundToPayment(
  prisma: PrismaClient,
  input: RefundInput,
): Promise<RefundResult> {
  const payment = await prisma.payment.findUnique({ where: { txRef: input.txRef } });
  if (!payment || input.refundAmountMinor <= 0) return { handled: false };

  const now = input.now ?? new Date();
  const totalRefunded = Math.min(
    payment.amount,
    payment.refundedAmountMinor + input.refundAmountMinor,
  );
  const isFullRefund = totalRefunded >= payment.amount;
  const paymentStatus = isFullRefund ? "refunded" : "partially_refunded";
  const action: PartialRefundAction = input.partialAction ?? "downgrade";

  await prisma.payment.update({
    where: { id: payment.id },
    data: { refundedAmountMinor: totalRefunded, status: paymentStatus },
  });

  const subscriptionAction = payment.userId
    ? await applySubscriptionRefundEffect(prisma, {
        userId: payment.userId,
        isFullOrRevoke: isFullRefund || action === "revoke",
        now,
      })
    : "none";

  await appendPaymentLog(prisma, {
    paymentId: payment.id,
    txRef: payment.txRef,
    transactionId: input.transactionId ?? payment.transactionId,
    event: isFullRefund ? "refund_full" : "refund_partial",
    status: paymentStatus,
    source: "webhook",
    amount: input.refundAmountMinor,
    currency: payment.currency,
    message: `action=${subscriptionAction}`,
  });

  return { handled: true, paymentStatus, subscriptionAction };
}
