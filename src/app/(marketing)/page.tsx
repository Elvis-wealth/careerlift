"use client";

import { ButtonLink } from "@/components/button";
import { MarketingTitle } from "@/components/marketing-title";
import { useMarketingView } from "@/components/marketing-view";
import { SITE_DESCRIPTION } from "@/lib/site";
import { MarketingSection } from "./sections";

export default function HomePage() {
  const { activeView } = useMarketingView();

  return (
    <>
      <MarketingTitle />
      <main className="flex flex-1 flex-col">
        {activeView ? (
          <MarketingSection id={activeView} />
        ) : (
          <section className="page-shell mt-16">
            <div className="max-w-3xl">
              <h1 className="hero-title font-bold tracking-tight text-foreground">
                Your experience counts.
                <br />
                Make your CV show it.
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-foreground sm:text-lg">
                {SITE_DESCRIPTION}
              </p>
              <div className="mt-8">
                <ButtonLink href="/sign-up" variant="primary" className="px-6 py-3 text-base">
                  Get Started
                </ButtonLink>
              </div>
            </div>
          </section>
        )}
      </main>
    </>
  );
}
