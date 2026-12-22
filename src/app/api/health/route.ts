import { NextResponse } from "next/server";
import { getDb } from "@/server/data/db";

export const dynamic = "force-dynamic";

export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    const prisma = getDb();
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    // Deliberately suppress error details so addresses and passwords never leak.
    return false;
  }
}

export async function GET(): Promise<NextResponse<{ status: "ok" | "not ok" }>> {
  const isHealthy = await checkDatabaseHealth();
  if (isHealthy) {
    return NextResponse.json({ status: "ok" }, { status: 200 });
  }
  return NextResponse.json({ status: "not ok" }, { status: 503 });
}
