"use client";

import { useState, type FormEvent } from "react";
import { Info } from "lucide-react";
import { Button } from "@/components/button";
import { TextInput } from "@/components/text-input";
import { normalizeEmail, validateEmail } from "@/lib/email-check";

export type AuthMode = "sign-up" | "sign-in";

const AUTH_CONTENT = {
  "sign-up": {
    heading: "Get Started",
    description: "Enter your email address to start with a 6-digit login code.",
    submitLabel: "Continue",
    alternatePrompt: "Already have an account?",
    alternateLabel: "Log in",
    alternateMode: "sign-in",
  },
  "sign-in": {
    heading: "Log in",
    description: "Enter your email address to start with a 6-digit login code.",
    submitLabel: "Send login code",
    alternatePrompt: "New to CareerLift?",
    alternateLabel: "Create an account",
    alternateMode: "sign-up",
  },
} as const;

function AuthNotice() {
  return (
    <p
      role="status"
      className="mt-4 flex items-start gap-2 rounded-token-sm border border-border p-3 text-sm text-foreground"
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>Login is not connected yet.</span>
    </p>
  );
}

function useEmailField() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | undefined>(undefined);
  const [submitted, setSubmitted] = useState(false);

  const normalizeAndValidate = () => {
    const normalized = normalizeEmail(email);
    setEmail(normalized);
    const validationError = validateEmail(normalized);
    setError(validationError ?? undefined);
    return validationError;
  };

  const handleChange = (value: string) => {
    setEmail(value);
    if (submitted) setSubmitted(false);
    if (value.trim() && !value.includes("@")) {
      setError("Enter a valid email address.");
    } else if (error) {
      setError(undefined);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(!normalizeAndValidate());
  };

  return { email, error, submitted, normalizeAndValidate, handleChange, handleSubmit };
}

function AuthForm({ submitLabel }: { submitLabel: string }) {
  const field = useEmailField();
  const isValid = validateEmail(field.email) === null;

  return (
    <>
      <form onSubmit={field.handleSubmit} noValidate className="mt-6 space-y-4">
        <TextInput
          id="email"
          name="email"
          type="email"
          label="Email address"
          autoComplete="email"
          autoFocus
          value={field.email}
          onChange={(event) => field.handleChange(event.target.value)}
          onBlur={field.normalizeAndValidate}
          error={field.error}
        />
        <Button type="submit" variant="primary" className="w-full" disabled={!isValid}>
          {submitLabel}
        </Button>
      </form>
      {field.submitted ? <AuthNotice /> : null}
    </>
  );
}

export function AuthCard({
  mode,
  onSwitch,
}: {
  mode: AuthMode;
  onSwitch: (mode: AuthMode) => void;
}) {
  const content = AUTH_CONTENT[mode];

  return (
    <div className="mx-auto w-full max-w-md rounded-token-md border border-border p-6 sm:p-8">
      <h1 className="text-2xl font-bold tracking-tight text-foreground">{content.heading}</h1>
      <p className="mt-2 text-sm leading-relaxed text-foreground">{content.description}</p>
      <AuthForm submitLabel={content.submitLabel} />
      <p className="mt-6 text-center text-sm text-foreground">
        {content.alternatePrompt}{" "}
        <button
          type="button"
          onClick={() => onSwitch(content.alternateMode)}
          className="focus-ring cursor-pointer font-medium underline underline-offset-4"
        >
          {content.alternateLabel}
        </button>
      </p>
    </div>
  );
}
