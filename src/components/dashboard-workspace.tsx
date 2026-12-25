"use client";

import { useState, type FormEvent } from "react";
import { ChatInput } from "@/components/chat-input";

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

export function DashboardWorkspace() {
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (next: string) => {
    setMessage(next);
    if (submitted) setSubmitted(false);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!message.trim()) return;
    setSubmitted(true);
    setMessage("");
  };

  return (
    <main className="flex flex-1 flex-col justify-between">
      <div className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-3xl space-y-6">
          <div className="space-y-2 text-center">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              What are we working on today?
            </h1>
            <p className="mx-auto max-w-xl text-sm leading-relaxed text-foreground opacity-80">
              Fix your CV, build one from scratch, or draft a cover letter for a specific job.
            </p>
          </div>
          <StarterGrid onPick={handleChange} />
        </div>
      </div>
      <ChatInput
        value={message}
        submitted={submitted}
        onChange={handleChange}
        onSubmit={handleSubmit}
      />
    </main>
  );
}
