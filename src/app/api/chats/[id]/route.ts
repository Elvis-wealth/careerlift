import { NextResponse } from "next/server";
import { getServerSession } from "@/server/auth/session";
import { deleteUserChat, getUserChat } from "@/server/data/chats";
import { getDb } from "@/server/data/db";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext): Promise<NextResponse> {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ message: "Sign in required." }, { status: 401 });
  }
  const { id } = await context.params;
  const chat = await getUserChat(getDb(), session.userId, id);
  if (!chat) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ chat }, { status: 200 });
}

export async function DELETE(_request: Request, context: RouteContext): Promise<NextResponse> {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ message: "Sign in required." }, { status: 401 });
  }
  const { id } = await context.params;
  const result = await deleteUserChat(getDb(), session.userId, id);
  if (!result.deleted) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ deleted: true }, { status: 200 });
}
