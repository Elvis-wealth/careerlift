import type { Metadata } from "next";
import { AuthFlow } from "@/components/auth-flow";

export const metadata: Metadata = {
  title: "Sign up",
  description: "Sign up or log in to CareerLift with your email address.",
};

export default function AuthPage() {
  return <AuthFlow />;
}
