"use client";

import { useState, type FormEvent } from "react";
import { Info, Send } from "lucide-react";
import { Button } from "@/components/button";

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
        placeholder="Ask CareerLift..."
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-token-sm border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-2 focus:border-foreground"
      />
    </>
  );
}

export function ChatInput() {
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!message.trim()) return;
    setSubmitted(true);
    setMessage("");
  };

  return (
    <div className="shrink-0 border-t border-border bg-background px-4 py-3 sm:px-6">
      {submitted ? <ChatNotice /> : null}
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <PromptField
          value={message}
          onChange={(next) => {
            setMessage(next);
            if (submitted) setSubmitted(false);
          }}
        />
        <Button
          type="submit"
          variant="primary"
          disabled={!message.trim()}
          aria-label="Send message"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Send</span>
        </Button>
      </form>
    </div>
  );
}
