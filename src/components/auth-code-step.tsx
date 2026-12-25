"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Info } from "lucide-react";
import { Button } from "@/components/button";
import { TextInput } from "@/components/text-input";
import {
  formatTimer,
  LOCKOUT_MESSAGE,
  OTP_EXPIRES_SECONDS,
  postAuthJson,
  RESEND_COOLDOWN_SECONDS,
  useCountdown,
} from "@/components/auth-helpers";

function StatusNotice({ text }: { text: string }) {
  return (
    <p
      role="status"
      className="mt-4 flex items-start gap-2 rounded-token-sm border border-border p-3 text-sm text-foreground"
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{text}</span>
    </p>
  );
}

function useVerifyHandler(email: string, expiresLeft: number) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleVerify = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (expiresLeft <= 0) {
      setError("This code has expired. Send a new one.");
      return;
    }
    setLoading(true);
    setError(undefined);
    const result = await postAuthJson("/api/auth/sign-in/email-otp", { email, otp: code.trim() });
    setLoading(false);
    if (result.status === 429 && result.data.locked) {
      setError(LOCKOUT_MESSAGE);
    } else if (!result.ok) {
      setError("Code is wrong or expired. Send a new one.");
    } else {
      router.push("/home");
    }
  };

  return { code, setCode, error, setError, status, setStatus, loading, setLoading, handleVerify };
}

function useResendAction(email: string, onSuccess: () => void) {
  const [resending, setResending] = useState(false);

  const resend = async (setError: (msg: string | undefined) => void) => {
    setResending(true);
    setError(undefined);
    const result = await postAuthJson("/api/auth/email-otp/send-verification-otp", {
      email,
      type: "sign-in",
    });
    setResending(false);
    if (result.status === 429 && result.data.locked) {
      setError(LOCKOUT_MESSAGE);
    } else if (!result.ok) {
      setError("Could not resend the code. Try again.");
    } else {
      onSuccess();
    }
  };

  return { resending, resend };
}

function CodeStepActions({
  resendLeft,
  busy,
  onResend,
  onBack,
}: {
  resendLeft: number;
  busy: boolean;
  onResend: () => void;
  onBack: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 text-sm">
      <button
        type="button"
        onClick={onResend}
        disabled={busy || resendLeft > 0}
        className="focus-ring cursor-pointer underline underline-offset-4 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {resendLeft > 0 ? `Resend code in ${resendLeft}s` : "Send it again"}
      </button>
      <button
        type="button"
        onClick={onBack}
        className="focus-ring cursor-pointer underline underline-offset-4"
      >
        Change email
      </button>
    </div>
  );
}

function OtpInputField({
  value,
  error,
  onChange,
}: {
  value: string;
  error: string | undefined;
  onChange: (value: string) => void;
}) {
  return (
    <TextInput
      id="otp"
      name="otp"
      type="text"
      inputMode="numeric"
      label="6-digit login code"
      autoComplete="one-time-code"
      autoFocus
      maxLength={6}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
      error={error}
    />
  );
}

function useCodeStepState(email: string) {
  const [expiresLeft, resetExpiry] = useCountdown(OTP_EXPIRES_SECONDS, true);
  const [resendLeft, resetResend] = useCountdown(RESEND_COOLDOWN_SECONDS, true);
  const verify = useVerifyHandler(email, expiresLeft);
  const { resending, resend } = useResendAction(email, () => {
    verify.setCode("");
    resetExpiry();
    resetResend();
    verify.setStatus("A new 6-digit code has been sent.");
  });
  return { expiresLeft, resendLeft, verify, resending, resend };
}

export function CodeStep({ email, onBack }: { email: string; onBack: () => void }) {
  const { expiresLeft, resendLeft, verify, resending, resend } = useCodeStepState(email);
  const busy = verify.loading || resending;
  return (
    <form onSubmit={(e) => void verify.handleVerify(e)} noValidate className="mt-4 space-y-3">
      {expiresLeft > 0 ? (
        <p className="text-sm text-foreground">Code expires in {formatTimer(expiresLeft)}.</p>
      ) : (
        <p role="status" className="text-sm text-foreground">
          This code has expired. Send a new one.
        </p>
      )}
      <OtpInputField
        value={verify.code}
        error={verify.error}
        onChange={(next) => {
          verify.setCode(next);
          if (verify.error) verify.setError(undefined);
        }}
      />
      <Button
        type="submit"
        variant="primary"
        className="w-full"
        disabled={busy || verify.code.length !== 6 || expiresLeft <= 0}
      >
        {verify.loading ? "Checking code..." : "Verify code"}
      </Button>
      <CodeStepActions
        resendLeft={resendLeft}
        busy={busy}
        onResend={() => void resend(verify.setError)}
        onBack={onBack}
      />
      {verify.status ? <StatusNotice text={verify.status} /> : null}
    </form>
  );
}
