"use client";

import type { FormEvent } from "react";
import { AlertTriangle, Send } from "lucide-react";
import { Button } from "@/components/button";

export interface ChatInputProps {
  value: string;
  loading: boolean;
  error: string | null;
  onChange: (next: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

function ChatError({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="mb-3 flex items-start gap-2 rounded-token-sm border border-border p-2.5 text-sm text-foreground"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}

function PromptField({
  value,
  disabled,
  onChange,
}: {
  value: string;
  disabled: boolean;
  onChange: (next: string) => void;
}) {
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
        disabled={disabled}
        placeholder="Paste CV text, a job advert, or ask a question..."
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-token-sm border border-border bg-background px-3 py-3 text-sm text-foreground focus:outline-none focus:border-2 focus:border-foreground disabled:opacity-60"
      />
    </>
  );
}

export function ChatInput({ value, loading, error, onChange, onSubmit }: ChatInputProps) {
  return (
    <div className="shrink-0 bg-background px-4 pb-6 pt-3 sm:px-6">
      <div className="mx-auto w-full max-w-3xl">
        {error ? <ChatError message={error} /> : null}
        <form onSubmit={onSubmit} className="flex items-center gap-2">
          <PromptField value={value} disabled={loading} onChange={onChange} />
          <Button
            type="submit"
            variant="primary"
            disabled={loading || !value.trim()}
            aria-label="Send message"
            className="py-3"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{loading ? "Sending..." : "Send"}</span>
          </Button>
        </form>
        <p className="mt-2 text-center text-xs text-foreground opacity-70">
          CareerLift never invents experience. Always review suggestions before accepting.
        </p>
      </div>
    </div>
  );
}
