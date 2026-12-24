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
      description="Account setup will use a 6-digit emailed code. No password is needed."
      alternatePrompt="Already have an account?"
      alternateLabel="Log in"
      alternateHref="/sign-in"
    />
  );
}
