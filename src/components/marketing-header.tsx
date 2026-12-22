"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { ButtonLink } from "@/components/button";
import { Container } from "@/components/container";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/pricing", label: "Pricing" },
  { href: "/testimonials", label: "Testimonials" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
] as const;

function DesktopNav() {
  return (
    <nav aria-label="Main navigation" className="hidden items-center gap-6 md:flex">
      {NAV_LINKS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="focus-ring text-sm font-medium text-foreground underline-offset-4 hover:underline"
        >
          {item.label}
        </Link>
      ))}
      <div className="flex items-center gap-3 pl-2">
        <ButtonLink href="/sign-in" variant="secondary">
          Log in
        </ButtonLink>
        <ButtonLink href="/sign-up" variant="primary">
          Get Started
        </ButtonLink>
      </div>
    </nav>
  );
}

function MobileMenu({ onClose }: { onClose: () => void }) {
  return (
    <nav
      id="mobile-marketing-menu"
      aria-label="Mobile navigation"
      className="border-t border-border bg-background md:hidden"
    >
      <Container className="flex flex-col gap-3 py-4">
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
        <div className="flex flex-col gap-2 border-t border-border pt-3">
          <ButtonLink href="/sign-in" variant="secondary" className="w-full">
            Log in
          </ButtonLink>
          <ButtonLink href="/sign-up" variant="primary" className="w-full">
            Get Started
          </ButtonLink>
        </div>
      </Container>
    </nav>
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
    <header className="w-full border-b border-border bg-background">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Link href="/" className="focus-ring text-lg font-bold tracking-tight text-foreground">
          CareerLift
        </Link>
        <DesktopNav />
        <button
          type="button"
          className="focus-ring inline-flex items-center justify-center rounded-token-sm border border-border bg-background p-2 text-foreground md:hidden"
          aria-expanded={menuOpen}
          aria-controls="mobile-marketing-menu"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </Container>
      {menuOpen ? <MobileMenu onClose={() => setMenuOpen(false)} /> : null}
    </header>
  );
}
