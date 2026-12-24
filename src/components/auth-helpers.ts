"use client";

import { useEffect, useState } from "react";

export const OTP_EXPIRES_SECONDS = 600;
export const RESEND_COOLDOWN_SECONDS = 60;
export const LOCKOUT_MESSAGE = "Too many wrong tries. Try again in 15 minutes.";

export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60)
    .toString()
    .padStart(2, "0");
  const secs = (safe % 60).toString().padStart(2, "0");
  return `${mins}:${secs}`;
}

export function useCountdown(initialSeconds: number, active: boolean): [number, () => void] {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);

  useEffect(() => {
    if (!active || secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [active, secondsLeft]);

  return [secondsLeft, () => setSecondsLeft(initialSeconds)];
}

export interface AuthApiResult {
  ok: boolean;
  status: number;
  data: {
    message?: string;
    locked?: boolean;
  };
}

export async function postAuthJson(
  url: string,
  payload: Record<string, string>,
): Promise<AuthApiResult> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = (await response.json().catch(() => ({}))) as AuthApiResult["data"];
  return { ok: response.ok, status: response.status, data };
}
