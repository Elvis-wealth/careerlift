import { isSectionEnabled, type MarketingSectionId } from "@/lib/marketing";

function PricingSection() {
  return (
    <section className="page-shell mt-16 pb-12">
      <div className="max-w-3xl space-y-8">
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

        <div className="rounded-token-md border border-border p-6">
          <h2 className="text-lg font-semibold text-foreground">Coming later</h2>
          <p className="mt-2 text-base leading-relaxed text-foreground">
            A paid plan is planned for a future version after testing. No price or launch date is
            promised yet.
          </p>
        </div>
      </div>
    </section>
  );
}

function AboutSection() {
  return (
    <section className="page-shell mt-16 pb-12">
      <div className="max-w-3xl space-y-6">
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
      <div className="max-w-3xl space-y-6">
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

export function MarketingSection({ id }: { id: MarketingSectionId }) {
  if (!isSectionEnabled(id)) return null;

  switch (id) {
    case "pricing":
      return <PricingSection />;
    case "about":
      return <AboutSection />;
    case "testimonials":
      return <TestimonialsSection />;
  }
}
