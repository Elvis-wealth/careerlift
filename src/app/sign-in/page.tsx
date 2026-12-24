import type { Metadata } from "next";
import { AuthCard } from "@/components/auth-card";

export const metadata: Metadata = {
  title: "Log in",
  description: "Sign in to CareerLift with a 6-digit emailed code.",
};

export default function SignInPage() {
  return (
    <AuthCard
      heading="Log in"
      description="Enter your email address to request a 6-digit login code. No password is needed."
      submitLabel="Send login code"
      alternatePrompt="New to CareerLift?"
      alternateLabel="Create an account"
      alternateHref="/sign-up"
    />
  );
}
