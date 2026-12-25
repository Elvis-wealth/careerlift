"use client";

import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { ButtonLink } from "@/components/button";
import { useMarketingView } from "@/components/marketing-view";
import { marketingSections, type MarketingSectionId, type MarketingViewId } from "@/lib/marketing";

function navButtonClasses(isActive: boolean): string {
  const base =
    "focus-ring cursor-pointer rounded-token-sm px-2 py-1 text-sm font-medium text-foreground underline-offset-8 decoration-2 hover:underline active:bg-primary active:text-primary-foreground";
  return isActive ? `${base} underline` : base;
}

function DesktopNav({
  activeView,
  onSelect,
}: {
  activeView: MarketingViewId | null;
  onSelect: (view: MarketingSectionId) => void;
}) {
  return (
    <nav aria-label="Main navigation" className="hidden items-center justify-center gap-6 md:flex">
      {marketingSections.map((item) => {
        const isActive = activeView === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            aria-current={isActive ? "true" : undefined}
            className={navButtonClasses(isActive)}
          >
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}

function MobileNavButton({
  item,
  isActive,
  onSelect,
}: {
  item: (typeof marketingSections)[number];
  isActive: boolean;
  onSelect: (view: MarketingSectionId) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(item.id)}
      aria-current={isActive ? "true" : undefined}
      className={`focus-ring cursor-pointer rounded-token-sm px-2 py-1.5 text-left text-base font-medium text-foreground underline-offset-4 decoration-2 hover:underline active:bg-primary active:text-primary-foreground ${
        isActive ? "underline" : ""
      }`}
    >
      {item.label}
    </button>
  );
}

function MobileMenu({
  activeView,
  onSelect,
  open,
}: {
  activeView: MarketingViewId | null;
  onSelect: (view: MarketingSectionId) => void;
  open: boolean;
}) {
  return (
    <nav
      id="mobile-marketing-menu"
      aria-label="Mobile navigation"
      hidden={!open}
      className="mt-4 border-t border-border bg-background pt-4 md:hidden"
    >
      <div className="flex flex-col gap-2">
        {marketingSections.map((item) => (
          <MobileNavButton
            key={item.id}
            item={item}
            isActive={activeView === item.id}
            onSelect={onSelect}
          />
        ))}
        <div className="pt-2">
          <ButtonLink href="/auth" variant="primary" className="w-full">
            Get Started
          </ButtonLink>
        </div>
      </div>
    </nav>
  );
}

function MenuToggleButton({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      className="focus-ring inline-flex items-center justify-center rounded-token-sm border border-border bg-background p-2 text-foreground hover:bg-primary hover:text-primary-foreground active:scale-[0.98] md:hidden"
      aria-expanded={open}
      aria-controls="mobile-marketing-menu"
      aria-label={open ? "Close menu" : "Open menu"}
      onClick={onToggle}
    >
      {open ? (
        <X className="h-5 w-5" aria-hidden="true" />
      ) : (
        <Menu className="h-5 w-5" aria-hidden="true" />
      )}
    </button>
  );
}

export function MarketingHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { activeView, setActiveView } = useMarketingView();

  useEffect(() => {
    if (!menuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  const handleSelect = (view: MarketingSectionId | null) => {
    setActiveView(view);
    setMenuOpen(false);
  };

  return (
    <header className="page-shell bg-background py-6">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => handleSelect(null)}
          className="focus-ring cursor-pointer rounded-token-sm px-1 py-0.5 text-lg font-bold tracking-tight text-foreground underline-offset-4 decoration-2 hover:underline active:bg-primary active:text-primary-foreground"
        >
          CareerLift
        </button>
        <DesktopNav activeView={activeView} onSelect={handleSelect} />
        <div className="hidden md:flex">
          <ButtonLink href="/auth" variant="primary">
            Get Started
          </ButtonLink>
        </div>
        <MenuToggleButton open={menuOpen} onToggle={() => setMenuOpen((open) => !open)} />
      </div>
      <MobileMenu activeView={activeView} onSelect={handleSelect} open={menuOpen} />
    </header>
  );
}
