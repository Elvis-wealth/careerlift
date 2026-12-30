import { NextResponse } from "next/server";
import { getServerSession } from "@/server/auth/session";
import { getDb } from "@/server/data/db";
import { getUserEntitlement } from "@/server/payments/entitlements";
import { calculateCancelProration } from "@/server/payments/proration";

export async function GET(): Promise<NextResponse> {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ message: "Sign in required." }, { status: 401 });
  }
  const prisma = getDb();
  const entitlement = await getUserEntitlement(prisma, session.userId);
  const sub = await prisma.subscription.findUnique({ where: { userId: session.userId } });
  const proration = calculateCancelProration(sub);
  return NextResponse.json({ subscription: { ...entitlement, ...proration } }, { status: 200 });
}
