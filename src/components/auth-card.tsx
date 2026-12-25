"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/button";
import { TextInput } from "@/components/text-input";
import { CodeStep } from "@/components/auth-code-step";
import { LOCKOUT_MESSAGE, postAuthJson } from "@/components/auth-helpers";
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

function useEmailField() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | undefined>(undefined);

  const normalizeAndValidate = () => {
    const normalized = normalizeEmail(email);
    setEmail(normalized);
    const validationError = validateEmail(normalized);
    setError(validationError ?? undefined);
    return { normalized, validationError };
  };

  const handleChange = (value: string) => {
    setEmail(value);
    if (value.trim() && !value.includes("@")) {
      setError("Enter a valid email address.");
    } else if (error) {
      setError(undefined);
    }
  };

  return { email, error, setError, normalizeAndValidate, handleChange };
}

function useSendCodeSubmit(
  field: ReturnType<typeof useEmailField>,
  onCodeSent: (email: string) => void,
) {
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { normalized, validationError } = field.normalizeAndValidate();
    if (validationError) return;
    setLoading(true);
    const result = await postAuthJson("/api/auth/email-otp/send-verification-otp", {
      email: normalized,
      type: "sign-in",
    });
    setLoading(false);
    if (result.status === 429 && result.data.locked) {
      field.setError(LOCKOUT_MESSAGE);
    } else if (!result.ok) {
      field.setError("Could not send your login code. Check email settings and try again.");
    } else {
      onCodeSent(normalized);
    }
  };

  return { loading, handleSubmit };
}

function EmailStep({
  submitLabel,
  onCodeSent,
}: {
  submitLabel: string;
  onCodeSent: (email: string) => void;
}) {
  const field = useEmailField();
  const { loading, handleSubmit } = useSendCodeSubmit(field, onCodeSent);
  const isValid = validateEmail(field.email) === null;

  return (
    <form onSubmit={(event) => void handleSubmit(event)} noValidate className="mt-6 space-y-4">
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
      <Button type="submit" variant="primary" className="w-full" disabled={loading || !isValid}>
        {loading ? "Sending your code" : submitLabel}
      </Button>
    </form>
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
  const [sentEmail, setSentEmail] = useState<string | null>(null);
  const cardClass = sentEmail ? "max-w-sm" : "max-w-md sm:p-8";
  const heading = sentEmail ? "Enter Code" : content.heading;
  const subtitle = sentEmail ? `Enter the 6-digit code sent to ${sentEmail}.` : content.description;

  return (
    <div className={`mx-auto w-full rounded-token-md border border-border p-6 ${cardClass}`}>
      <h1 className="text-2xl font-bold tracking-tight text-foreground">{heading}</h1>
      <p className="mt-2 text-sm leading-relaxed text-foreground">{subtitle}</p>
      {sentEmail ? (
        <CodeStep email={sentEmail} onBack={() => setSentEmail(null)} />
      ) : (
        <EmailStep submitLabel={content.submitLabel} onCodeSent={setSentEmail} />
      )}
      <p className={`${sentEmail ? "mt-4" : "mt-6"} text-center text-sm text-foreground`}>
        {content.alternatePrompt}{" "}
        <button
          type="button"
          onClick={() => {
            setSentEmail(null);
            onSwitch(content.alternateMode);
          }}
          className="focus-ring cursor-pointer font-medium underline underline-offset-4"
        >
          {content.alternateLabel}
        </button>
      </p>
    </div>
  );
}
