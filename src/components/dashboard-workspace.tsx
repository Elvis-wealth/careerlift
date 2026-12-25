"use client";

import { useState, type FormEvent } from "react";
import { ChatInput } from "@/components/chat-input";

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

function MessageList({ turns, loading }: { turns: ChatTurn[]; loading: boolean }) {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      {turns.map((turn, index) => (
        <article
          key={`${turn.role}-${index}`}
          className={`rounded-token-md border border-border p-4 text-sm leading-relaxed whitespace-pre-wrap ${
            turn.role === "user"
              ? "ml-auto max-w-xl bg-primary text-primary-foreground"
              : "bg-background text-foreground"
          }`}
        >
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide opacity-80">
            {turn.role === "user" ? "You" : "CareerLift"}
          </p>
          <p>{turn.content}</p>
        </article>
      ))}
      {loading ? (
        <p role="status" className="text-sm text-foreground opacity-70">
          Thinking...
        </p>
      ) : null}
    </div>
  );
}

function useChatState() {
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = message.trim();
    if (!trimmed || loading) return;
    setError(null);
    setMessage("");
    setTurns((prev) => [...prev, { role: "user", content: trimmed }]);
    setLoading(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        reply?: string;
        message?: string;
      };
      if (!response.ok || !data.reply) {
        setError(data.message ?? "Could not get a reply. Try again.");
      } else {
        setTurns((prev) => [...prev, { role: "assistant", content: data.reply! }]);
      }
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  return { turns, message, setMessage, loading, error, setError, handleSubmit };
}

export function DashboardWorkspace() {
  const chat = useChatState();

  return (
    <main className="flex flex-1 flex-col justify-between">
      <div className="flex flex-1 flex-col px-4 py-8 sm:px-6">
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
          <MessageList turns={chat.turns} loading={chat.loading} />
        )}
      </div>
      <ChatInput
        value={chat.message}
        loading={chat.loading}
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
