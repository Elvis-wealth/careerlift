import type { Metadata } from "next";
import { Container } from "@/components/container";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Version 1 of CareerLift is free while we test. A paid plan is planned for later.",
  alternates: { canonical: "/pricing" },
};

export default function PricingPage() {
  return (
    <main className="flex-1 py-12">
      <Container className="max-w-3xl space-y-8">
        <section className="space-y-4">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Pricing</h1>
          <div className="rounded-token-md border border-border p-6">
            <h2 className="text-xl font-semibold text-foreground">
              Version 1 is free while we test
            </h2>
            <p className="mt-2 text-base leading-relaxed text-foreground">
              There is no checkout or payment required in version 1.
            </p>
          </div>
        </section>

        <section className="rounded-token-md border border-border p-6">
          <h2 className="text-lg font-semibold text-foreground">Coming later</h2>
          <p className="mt-2 text-base leading-relaxed text-foreground">
            A paid plan is planned for a future version after testing. No price or launch date is
            promised yet.
          </p>
        </section>
      </Container>
    </main>
  );
}
