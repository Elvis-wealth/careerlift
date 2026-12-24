"use client";

import { useMarketingView } from "@/components/marketing-view";
import { footerSections } from "@/lib/marketing";

export function MarketingFooter() {
  const { activeView, setActiveView } = useMarketingView();

  return (
    <footer className="page-shell mt-auto bg-background py-6">
      <div className="flex flex-col gap-3 border-t border-border pt-6 text-sm text-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>© CareerLift</p>
        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-6">
          {footerSections.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={`focus-ring cursor-pointer text-sm text-foreground underline-offset-4 hover:underline ${
                  isActive ? "underline" : ""
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>
    </footer>
  );
}
