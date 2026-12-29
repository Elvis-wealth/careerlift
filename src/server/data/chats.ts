import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma";

export const MAX_CHAT_TITLE_LENGTH = 60;
export const MAX_CHAT_LIST_LIMIT = 50;

export type ChatRole = "user" | "assistant";

export interface ChatSummary {
  id: string;
  title: string;
  updatedAt: Date;
}

export interface StoredChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: Date;
}

export interface ChatWithMessages extends ChatSummary {
  messages: StoredChatMessage[];
}

export function buildChatTitle(firstMessage: string): string {
  const collapsed = firstMessage.replace(/\s+/g, " ").trim();
  if (!collapsed) return "New chat";
  if (collapsed.length <= MAX_CHAT_TITLE_LENGTH) return collapsed;
  return `${collapsed.slice(0, MAX_CHAT_TITLE_LENGTH - 3).trimEnd()}...`;
}

/**
 * Lists chats owned by userId only, newest first.
 */
export async function listUserChats(prisma: PrismaClient, userId: string): Promise<ChatSummary[]> {
  return prisma.chat.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    take: MAX_CHAT_LIST_LIMIT,
    select: { id: true, title: true, updatedAt: true },
  });
}

/**
 * Fetches one chat with ordered messages. Scopes userId inside the query
 * so another user's chat returns null (caller responds 404).
 */
export async function getUserChat(
  prisma: PrismaClient,
  userId: string,
  chatId: string,
): Promise<ChatWithMessages | null> {
  const chat = await prisma.chat.findFirst({
    where: { id: chatId, userId },
    select: {
      id: true,
      title: true,
      updatedAt: true,
      messages: {
        orderBy: { createdAt: "asc" },
        select: { id: true, role: true, content: true, createdAt: true },
      },
    },
  });
  if (!chat) return null;
  return {
    id: chat.id,
    title: chat.title,
    updatedAt: chat.updatedAt,
    messages: chat.messages.map((msg) => ({
      id: msg.id,
      role: msg.role === "assistant" ? "assistant" : "user",
      content: msg.content,
      createdAt: msg.createdAt,
    })),
  };
}

export async function createChat(
  prisma: PrismaClient,
  userId: string,
  firstMessage: string,
): Promise<ChatSummary> {
  return prisma.chat.create({
    data: {
      id: randomUUID(),
      userId,
      title: buildChatTitle(firstMessage),
    },
    select: { id: true, title: true, updatedAt: true },
  });
}

/**
 * Appends one message and bumps chat.updatedAt atomically.
 */
export async function appendChatMessage(
  prisma: PrismaClient,
  input: { chatId: string; role: ChatRole; content: string },
): Promise<StoredChatMessage> {
  const now = new Date();
  const [message] = await prisma.$transaction([
    prisma.chatMessage.create({
      data: {
        id: randomUUID(),
        chatId: input.chatId,
        role: input.role,
        content: input.content,
        createdAt: now,
      },
      select: { id: true, role: true, content: true, createdAt: true },
    }),
    prisma.chat.update({
      where: { id: input.chatId },
      data: { updatedAt: now },
    }),
  ]);
  return {
    id: message.id,
    role: message.role === "assistant" ? "assistant" : "user",
    content: message.content,
    createdAt: message.createdAt,
  };
}

/**
 * Deletes a chat only if owned by userId. Safe to run twice.
 */
export async function deleteUserChat(
  prisma: PrismaClient,
  userId: string,
  chatId: string,
): Promise<{ deleted: boolean }> {
  const result = await prisma.chat.deleteMany({
    where: { id: chatId, userId },
  });
  return { deleted: result.count > 0 };
}
