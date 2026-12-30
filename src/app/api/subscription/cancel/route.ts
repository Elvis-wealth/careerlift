import { NextResponse } from "next/server";
import { getServerSession } from "@/server/auth/session";
import { getDb } from "@/server/data/db";
import { cancelUserSubscription } from "@/server/payments/entitlements";

export async function POST(): Promise<NextResponse> {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ message: "Sign in required." }, { status: 401 });
  }
  const updated = await cancelUserSubscription(getDb(), session.userId);
  if (!updated) {
    return NextResponse.json({ message: "No active subscription found." }, { status: 404 });
  }
  return NextResponse.json({ subscription: updated }, { status: 200 });
}
