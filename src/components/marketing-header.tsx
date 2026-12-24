"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { ButtonLink } from "@/components/button";

const NAV_LINKS = [
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About" },
  { href: "/testimonials", label: "Testimonials" },
] as const;

function navLinkClasses(isActive: boolean): string {
  const base =
    "focus-ring rounded-token-sm px-2 py-1 text-sm font-medium text-foreground underline-offset-8 decoration-2 hover:underline active:bg-primary active:text-primary-foreground";
  return isActive ? `${base} underline` : base;
}

function DesktopNav({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="Main navigation" className="hidden items-center justify-center gap-6 md:flex">
      {NAV_LINKS.map((item) => {
        const isActive = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={navLinkClasses(isActive)}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function MobileMenu({ pathname, onClose }: { pathname: string; onClose: () => void }) {
  return (
    <nav
      id="mobile-marketing-menu"
      aria-label="Mobile navigation"
      className="mt-4 border-t border-border bg-background pt-4 md:hidden"
    >
      <div className="flex flex-col gap-2">
        {NAV_LINKS.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              aria-current={isActive ? "page" : undefined}
              className={`focus-ring rounded-token-sm px-2 py-1.5 text-base font-medium text-foreground underline-offset-4 decoration-2 hover:underline active:bg-primary active:text-primary-foreground ${
                isActive ? "underline" : ""
              }`}
            >
              {item.label}
            </Link>
          );
        })}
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
  const pathname = usePathname();

  useEffect(() => {
    if (!menuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  return (
    <header className="mx-4 bg-background py-6 sm:mx-6 lg:mx-[200px]">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/"
          className="focus-ring rounded-token-sm px-1 py-0.5 text-lg font-bold tracking-tight text-foreground underline-offset-4 decoration-2 hover:underline active:bg-primary active:text-primary-foreground"
        >
          CareerLift
        </Link>
        <DesktopNav pathname={pathname} />
        <div className="hidden md:flex">
          <ButtonLink href="/sign-up" variant="primary">
            Get Started
          </ButtonLink>
        </div>
        <MenuToggleButton open={menuOpen} onToggle={() => setMenuOpen((open) => !open)} />
      </div>
      {menuOpen ? <MobileMenu pathname={pathname} onClose={() => setMenuOpen(false)} /> : null}
    </header>
  );
}
