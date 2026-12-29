import Link from "next/link";
import { isSectionEnabled, type MarketingViewId } from "@/lib/marketing";

function PricingSection() {
  return (
    <section className="page-shell mt-16 pb-12">
      <div className="space-y-8">
        <div className="space-y-4">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Pricing</h1>
          <div className="rounded-token-md border border-border p-6">
            <h2 className="text-xl font-semibold text-foreground">
              Version 1 is free while we test
            </h2>
            <p className="mt-2 text-base leading-relaxed text-foreground">
              There is no checkout or payment required in version 1.
            </p>
          </div>
        </div>

        <div className="space-y-4 rounded-token-md border border-border p-6">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Coming later</h2>
            <p className="mt-2 text-base leading-relaxed text-foreground">
              A paid plan is planned for a future version after testing. No price or launch date is
              promised yet.
            </p>
          </div>
          <Link
            href="/test-payment"
            className="focus-ring inline-flex min-h-11 items-center justify-center rounded-token-md border border-primary bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-background hover:text-foreground hover:border-border active:scale-[0.98]"
          >
            Upgrade plan
          </Link>
        </div>
      </div>
    </section>
  );
}

function AboutSection() {
  return (
    <section className="page-shell mt-16 pb-12">
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">About CareerLift</h1>
        <p className="text-base leading-relaxed text-foreground">
          CareerLift is an installable web app being built to help Nigerian graduates aged 18 and
          older fix an existing CV, build one from nothing, and write a cover letter matched to a
          specific job advert.
        </p>
        <div className="space-y-2 rounded-token-md border border-border p-6">
          <p className="text-sm text-foreground">
            <strong>Owner:</strong> Elvis Okolo
          </p>
          <p className="text-sm text-foreground">
            <strong>Target launch:</strong> 31 March 2027
          </p>
          <p className="text-sm text-foreground">
            <strong>Current status:</strong> Early scaffold preview. Login, AI coaching, and CV
            tools are not connected yet.
          </p>
        </div>
      </div>
    </section>
  );
}

function TestimonialsSection() {
  return (
    <section className="page-shell mt-16 pb-12">
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Testimonials</h1>
        <div className="rounded-token-md border border-border p-6">
          <p className="text-base leading-relaxed text-foreground">
            Placeholder — no user testimonials yet. Real stories will be added after graduate
            testing.
          </p>
        </div>
      </div>
    </section>
  );
}

function PrivacySection() {
  return (
    <section className="page-shell mt-16 pb-12">
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Privacy Policy</h1>
        <div className="rounded-token-md border border-border p-6">
          <p className="text-base leading-relaxed text-foreground">
            Placeholder — the final privacy notice is pending legal review under the Nigeria Data
            Protection Act 2023. No personal data or CVs are collected in this scaffold preview.
          </p>
        </div>
      </div>
    </section>
  );
}

function TermsSection() {
  return (
    <section className="page-shell mt-16 pb-12">
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Terms of Service</h1>
        <div className="rounded-token-md border border-border p-6">
          <p className="text-base leading-relaxed text-foreground">
            Placeholder — final terms of service will be published before launch. Login, AI
            coaching, and payments are not active in this scaffold preview.
          </p>
        </div>
      </div>
    </section>
  );
}

export function MarketingSection({ id }: { id: MarketingViewId }) {
  if (!isSectionEnabled(id)) return null;

  switch (id) {
    case "pricing":
      return <PricingSection />;
    case "about":
      return <AboutSection />;
    case "testimonials":
      return <TestimonialsSection />;
    case "privacy":
      return <PrivacySection />;
    case "terms":
      return <TermsSection />;
  }
}
