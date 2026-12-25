"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AuthCard, type AuthMode } from "@/components/auth-card";
import { pageTitle } from "@/lib/site";

export function AuthFlow() {
  const [mode, setMode] = useState<AuthMode>("sign-up");

  useEffect(() => {
    document.title = pageTitle(mode === "sign-up" ? "Sign up" : "Log in");
  }, [mode]);

  return (
    <div className="screen-height flex flex-col bg-background text-foreground">
      <header className="page-shell py-6">
        <Link
          href="/"
          className="focus-ring inline-block rounded-token-sm px-1 py-0.5 text-lg font-bold tracking-tight text-foreground underline-offset-4 decoration-2 hover:underline"
        >
          CareerLift
        </Link>
      </header>
      <main className="page-shell mt-12 flex flex-1 flex-col pb-12">
        <AuthCard mode={mode} onSwitch={setMode} />
      </main>
    </div>
  );
}
