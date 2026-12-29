import { describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@/generated/prisma";
import { matchesDistressPhrase } from "@/server/ai/distress";
import {
  appendChatMessage,
  buildChatTitle,
  createChat,
  deleteUserChat,
  getUserChat,
  listUserChats,
} from "@/server/data/chats";

interface FakeChatRow {
  id: string;
  userId: string;
  title: string;
  updatedAt: Date;
}

interface FakeMessageRow {
  id: string;
  chatId: string;
  role: string;
  content: string;
  createdAt: Date;
}

function createFakeChatPrisma() {
  const chats = new Map<string, FakeChatRow>();
  const messages: FakeMessageRow[] = [];

  const prisma = {
    chat: {
      findMany: vi.fn(async ({ where }: { where: { userId: string } }) =>
        Array.from(chats.values())
          .filter((c) => c.userId === where.userId)
          .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()),
      ),
      findFirst: vi.fn(async ({ where }: { where: { id: string; userId: string } }) => {
        const chat = chats.get(where.id);
        if (!chat || chat.userId !== where.userId) return null;
        return {
          ...chat,
          messages: messages
            .filter((m) => m.chatId === chat.id)
            .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()),
        };
      }),
      create: vi.fn(async ({ data }: { data: { id: string; userId: string; title: string } }) => {
        const row: FakeChatRow = { ...data, updatedAt: new Date() };
        chats.set(row.id, row);
        return row;
      }),
      update: vi.fn(
        async ({ where, data }: { where: { id: string }; data: { updatedAt: Date } }) => {
          const row = chats.get(where.id);
          if (row) row.updatedAt = data.updatedAt;
          return row;
        },
      ),
      deleteMany: vi.fn(async ({ where }: { where: { id: string; userId: string } }) => {
        const row = chats.get(where.id);
        if (!row || row.userId !== where.userId) return { count: 0 };
        chats.delete(where.id);
        return { count: 1 };
      }),
    },
    chatMessage: {
      create: vi.fn(async ({ data }: { data: FakeMessageRow }) => {
        messages.push(data);
        return data;
      }),
    },
    $transaction: vi.fn(async (ops: Array<Promise<unknown>>) => Promise.all(ops)),
  } as unknown as PrismaClient;

  return { prisma, chats, messages };
}

describe("chat persistence data layer", () => {
  it("builds clean short titles capped at 60 characters", () => {
    expect(buildChatTitle("  Help   me\nreview my CV  ")).toBe("Help me review my CV");
    const longTitle = buildChatTitle("a".repeat(80));
    expect(longTitle.length).toBeLessThanOrEqual(60);
    expect(longTitle.endsWith("...")).toBe(true);
  });

  it("isolates chats strictly by userId (User B gets null / not deleted for User A)", async () => {
    const { prisma } = createFakeChatPrisma();
    const chatA = await createChat(prisma, "user-a", "Review my NYSC CV");

    expect(await listUserChats(prisma, "user-a")).toHaveLength(1);
    expect(await listUserChats(prisma, "user-b")).toHaveLength(0);
    expect(await getUserChat(prisma, "user-b", chatA.id)).toBeNull();
    expect(await deleteUserChat(prisma, "user-b", chatA.id)).toEqual({ deleted: false });
  });

  it("saves messages in order and deletes idempotently", async () => {
    const { prisma } = createFakeChatPrisma();
    const chat = await createChat(prisma, "user-a", "Build my CV");

    await appendChatMessage(prisma, { chatId: chat.id, role: "user", content: "Hello" });
    await appendChatMessage(prisma, {
      chatId: chat.id,
      role: "assistant",
      content: "Tell me about your NYSC role.",
    });

    const loaded = await getUserChat(prisma, "user-a", chat.id);
    expect(loaded?.messages.map((m) => m.role)).toEqual(["user", "assistant"]);

    expect(await deleteUserChat(prisma, "user-a", chat.id)).toEqual({ deleted: true });
    expect(await deleteUserChat(prisma, "user-a", chat.id)).toEqual({ deleted: false });
  });

  it("flags distress messages so chat route skips saving anything", () => {
    expect(matchesDistressPhrase("I feel like I want to die")).toBe(true);
  });
});
