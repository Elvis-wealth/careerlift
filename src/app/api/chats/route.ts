import { NextResponse } from "next/server";
import { getServerSession } from "@/server/auth/session";
import { listUserChats } from "@/server/data/chats";
import { getDb } from "@/server/data/db";

export async function GET(): Promise<NextResponse> {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ message: "Sign in required." }, { status: 401 });
  }
  const chats = await listUserChats(getDb(), session.userId);
  return NextResponse.json({ chats }, { status: 200 });
}
