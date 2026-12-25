"use client";

import { useMarketingView } from "@/components/marketing-view";
import { footerSections } from "@/lib/marketing";

export function MarketingFooter() {
  const { activeView, setActiveView } = useMarketingView();

  return (
    <footer className="mt-auto border-t border-border bg-background">
      <div className="page-shell py-6">
        <div className="flex flex-col gap-3 text-sm text-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© CareerLift</p>
          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-6">
            {footerSections.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  aria-current={isActive ? "true" : undefined}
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
      </div>
    </footer>
  );
}
