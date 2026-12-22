import type { Metadata } from "next";
import { Container } from "@/components/container";

export const metadata: Metadata = {
  title: "Testimonials",
  description: "Placeholder page for future CareerLift graduate stories after testing is complete.",
  alternates: { canonical: "/testimonials" },
};

export default function TestimonialsPage() {
  return (
    <main className="flex-1 py-12">
      <Container className="max-w-3xl space-y-6">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Testimonials</h1>
        <div className="rounded-token-md border border-border p-6">
          <p className="text-base leading-relaxed text-foreground">
            Placeholder — no user testimonials yet. Real stories will be added after graduate
            testing.
          </p>
        </div>
      </Container>
    </main>
  );
}
