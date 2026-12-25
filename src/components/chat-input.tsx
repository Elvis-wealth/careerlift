"use client";

import type { FormEvent } from "react";
import { Info, Send } from "lucide-react";
import { Button } from "@/components/button";

export interface ChatInputProps {
  value: string;
  submitted: boolean;
  onChange: (next: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

function ChatNotice() {
  return (
    <p
      role="status"
      className="mb-3 flex items-start gap-2 rounded-token-sm border border-border p-2.5 text-sm text-foreground"
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>Chat is not connected yet.</span>
    </p>
  );
}

function PromptField({ value, onChange }: { value: string; onChange: (next: string) => void }) {
  return (
    <>
      <label htmlFor="chat-prompt" className="sr-only">
        Message CareerLift
      </label>
      <input
        id="chat-prompt"
        name="prompt"
        type="text"
        autoFocus
        placeholder="Paste CV text, a job advert, or ask a question..."
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-token-sm border border-border bg-background px-3 py-3 text-sm text-foreground focus:outline-none focus:border-2 focus:border-foreground"
      />
    </>
  );
}

export function ChatInput({ value, submitted, onChange, onSubmit }: ChatInputProps) {
  return (
    <div className="shrink-0 bg-background px-4 pb-6 pt-3 sm:px-6">
      <div className="mx-auto w-full max-w-3xl">
        {submitted ? <ChatNotice /> : null}
        <form onSubmit={onSubmit} className="flex items-center gap-2">
          <PromptField value={value} onChange={onChange} />
          <Button
            type="submit"
            variant="primary"
            disabled={!value.trim()}
            aria-label="Send message"
            className="py-3"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Send</span>
          </Button>
        </form>
        <p className="mt-2 text-center text-xs text-foreground opacity-70">
          CareerLift never invents experience. Chat is not connected yet.
        </p>
      </div>
    </div>
  );
}
