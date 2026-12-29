"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChatInput } from "@/components/chat-input";
import { CHATS_UPDATED_EVENT } from "@/components/dashboard-sidebar";
import { FormattedMessage } from "@/components/formatted-message";

interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

const STARTER_PROMPTS = [
  {
    title: "Review my CV",
    description: "Paste your CV text for line-by-line suggestions.",
    prompt: "Help me review my CV line by line.",
  },
  {
    title: "Build a CV from scratch",
    description: "Start with your education, NYSC, SIWES, and projects.",
    prompt: "Help me build my CV from scratch using my NYSC and SIWES experience.",
  },
  {
    title: "Write a cover letter",
    description: "Paste a job advert to match it to your real experience.",
    prompt: "Help me write a cover letter matched to a job advert.",
  },
] as const;

function StarterGrid({ onPick }: { onPick: (prompt: string) => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {STARTER_PROMPTS.map((item) => (
        <button
          key={item.title}
          type="button"
          onClick={() => onPick(item.prompt)}
          className="focus-ring cursor-pointer rounded-token-md border border-border bg-background p-4 text-left text-foreground hover:bg-primary hover:text-primary-foreground active:scale-[0.98]"
        >
          <p className="text-sm font-semibold">{item.title}</p>
          <p className="mt-1 text-xs leading-relaxed opacity-80">{item.description}</p>
        </button>
      ))}
    </div>
  );
}

function MessageList({
  turns,
  waitingForFirstChunk,
}: {
  turns: ChatTurn[];
  waitingForFirstChunk: boolean;
}) {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      {turns.map((turn, index) => (
        <article
          key={`${turn.role}-${index}`}
          className={`rounded-token-md border border-border p-4 text-sm leading-relaxed ${
            turn.role === "user"
              ? "ml-auto max-w-xl whitespace-pre-wrap bg-primary text-primary-foreground"
              : "bg-background text-foreground"
          }`}
        >
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide opacity-80">
            {turn.role === "user" ? "You" : "CareerLift"}
          </p>
          {turn.role === "assistant" ? (
            <FormattedMessage content={turn.content} />
          ) : (
            <p>{turn.content}</p>
          )}
        </article>
      ))}
      {waitingForFirstChunk ? (
        <p role="status" className="text-sm text-foreground opacity-70">
          Thinking...
        </p>
      ) : null}
    </div>
  );
}

function appendChunkToLastTurn(turns: ChatTurn[], chunk: string): ChatTurn[] {
  const last = turns[turns.length - 1];
  if (last && last.role === "assistant") {
    return [...turns.slice(0, -1), { role: "assistant", content: last.content + chunk }];
  }
  return [...turns, { role: "assistant", content: chunk }];
}

async function consumeTextStream(
  body: ReadableStream<Uint8Array>,
  onChunk: (chunk: string) => void,
): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const text = decoder.decode(value, { stream: true });
    if (text) onChunk(text);
  }
  const trailing = decoder.decode();
  if (trailing) onChunk(trailing);
}

async function requestChatStream(
  payload: { message: string; chatId?: string },
  onChunk: (chunk: string) => void,
): Promise<{ error?: string; chatId?: string }> {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok || !response.body) {
    const data = (await response.json().catch(() => ({}))) as { message?: string };
    return { error: data.message ?? "Could not get a reply. Try again." };
  }
  const nextChatId = response.headers.get("X-Chat-Id") ?? undefined;
  await consumeTextStream(response.body, onChunk);
  return { chatId: nextChatId };
}

function useLoadActiveChat(urlChatId: string | null) {
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | undefined>(urlChatId ?? undefined);

  useEffect(() => {
    setActiveChatId(urlChatId ?? undefined);
    if (!urlChatId) {
      setTurns([]);
      return;
    }
    let cancelled = false;
    void fetch(`/api/chats/${encodeURIComponent(urlChatId)}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { chat?: { messages?: ChatTurn[] } } | null) => {
        if (!cancelled) setTurns(data?.chat?.messages ?? []);
      })
      .catch(() => {
        if (!cancelled) setTurns([]);
      });
    return () => {
      cancelled = true;
    };
  }, [urlChatId]);

  return { turns, setTurns, activeChatId, setActiveChatId };
}

function useChatState() {
  const router = useRouter();
  const urlChatId = useSearchParams().get("chat");
  const { turns, setTurns, activeChatId, setActiveChatId } = useLoadActiveChat(urlChatId);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "streaming">("idle");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = message.trim();
    if (!trimmed || status !== "idle") return;
    setError(null);
    setMessage("");
    setTurns((prev) => [...prev, { role: "user", content: trimmed }]);
    setStatus("loading");
    try {
      const result = await requestChatStream(
        { message: trimmed, chatId: activeChatId },
        (chunk) => {
          setStatus("streaming");
          setTurns((prev) => appendChunkToLastTurn(prev, chunk));
        },
      );
      if (result.error) setError(result.error);
      if (result.chatId && result.chatId !== activeChatId) {
        setActiveChatId(result.chatId);
        router.replace(`/home?chat=${encodeURIComponent(result.chatId)}`);
        window.dispatchEvent(new Event(CHATS_UPDATED_EVENT));
      }
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setStatus("idle");
    }
  };

  return { turns, message, setMessage, status, error, setError, handleSubmit };
}

export function DashboardWorkspace() {
  const chat = useChatState();

  return (
    <main className="flex flex-1 flex-col justify-between">
      <div className="flex flex-1 flex-col px-4 py-8 sm:px-6">
        <p className="mx-auto mb-4 text-center text-xs text-foreground opacity-70">
          Automatic routing: quick questions and detailed coaching are matched for you.
        </p>
        {chat.turns.length === 0 ? (
          <div className="m-auto w-full max-w-3xl space-y-6">
            <div className="space-y-2 text-center">
              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                What are we working on today?
              </h1>
              <p className="mx-auto max-w-xl text-sm leading-relaxed text-foreground opacity-80">
                Fix your CV, build one from scratch, or draft a cover letter for a specific job.
              </p>
            </div>
            <StarterGrid onPick={(text) => chat.setMessage(text)} />
          </div>
        ) : (
          <MessageList turns={chat.turns} waitingForFirstChunk={chat.status === "loading"} />
        )}
      </div>
      <ChatInput
        value={chat.message}
        loading={chat.status !== "idle"}
        error={chat.error}
        onChange={(next) => {
          chat.setMessage(next);
          if (chat.error) chat.setError(null);
        }}
        onSubmit={(event) => void chat.handleSubmit(event)}
      />
    </main>
  );
}
