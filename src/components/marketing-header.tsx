"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { ButtonLink } from "@/components/button";

const NAV_LINKS = [
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About" },
  { href: "/testimonials", label: "Testimonials" },
] as const;

function DesktopNav() {
  return (
    <nav aria-label="Main navigation" className="hidden items-center justify-center gap-8 md:flex">
      {NAV_LINKS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="focus-ring text-sm font-medium text-foreground underline-offset-4 hover:underline"
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

function MobileMenu({ onClose }: { onClose: () => void }) {
  return (
    <nav
      id="mobile-marketing-menu"
      aria-label="Mobile navigation"
      className="mt-4 border-t border-border bg-background pt-4 md:hidden"
    >
      <div className="flex flex-col gap-3">
        {NAV_LINKS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            onClick={onClose}
            className="focus-ring py-1 text-base font-medium text-foreground underline-offset-4 hover:underline"
          >
            {item.label}
          </Link>
        ))}
        <div className="pt-2">
          <ButtonLink href="/sign-up" variant="primary" className="w-full">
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
      className="focus-ring inline-flex items-center justify-center rounded-token-sm border border-border bg-background p-2 text-foreground md:hidden"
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

  useEffect(() => {
    if (!menuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  return (
    <header className="mx-4 bg-background py-16 sm:mx-6 lg:mx-[200px]">
      <div className="flex items-center justify-between gap-4">
        <Link href="/" className="focus-ring text-lg font-bold tracking-tight text-foreground">
          CareerLift
        </Link>
        <DesktopNav />
        <div className="hidden md:flex">
          <ButtonLink href="/sign-up" variant="primary">
            Get Started
          </ButtonLink>
        </div>
        <MenuToggleButton open={menuOpen} onToggle={() => setMenuOpen((open) => !open)} />
      </div>
      {menuOpen ? <MobileMenu onClose={() => setMenuOpen(false)} /> : null}
    </header>
  );
}
