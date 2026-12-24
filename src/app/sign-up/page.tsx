import type { Metadata } from "next";
import { AuthCard } from "@/components/auth-card";

export const metadata: Metadata = {
  title: "Sign up",
  description: "Create a CareerLift account with your email address.",
};

export default function SignUpPage() {
  return (
    <AuthCard
      heading="Get Started"
      description="Enter your email address to start with a 6-digit login code. No password is needed."
      submitLabel="Continue"
      alternatePrompt="Already have an account?"
      alternateLabel="Log in"
      alternateHref="/sign-in"
    />
  );
}
