import { NextResponse } from "next/server";
import { getDb } from "@/server/data/db";
import {
  fetchRecentFlutterwaveTransactions,
  reconcileTransactions,
  verifyCronSecret,
} from "@/server/payments/reconcile";

export async function GET(request: Request): Promise<NextResponse> {
  if (!verifyCronSecret(request.headers.get("authorization"))) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const transactions = await fetchRecentFlutterwaveTransactions();
    const summary = await reconcileTransactions(getDb(), transactions);
    return NextResponse.json({ ok: true, ...summary }, { status: 200 });
  } catch {
    return NextResponse.json(
      { message: "Could not reconcile Flutterwave transactions right now." },
      { status: 502 },
    );
  }
}
