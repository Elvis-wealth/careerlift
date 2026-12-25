"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Menu, X } from "lucide-react";

const COMING_SOON_ITEMS = [
  "Add CV",
  "Scan CV",
  "Guided Form",
  "CV Review",
  "Job Advert",
  "Cover Letter",
  "Download",
  "Account",
] as const;

function SidebarNav({ onClose }: { onClose?: () => void }) {
  return (
    <nav aria-label="Dashboard navigation" className="flex flex-col gap-1">
      <Link
        href="/home"
        aria-current="page"
        onClick={onClose}
        className="focus-ring rounded-token-sm border border-border bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"
      >
        Home
      </Link>
      {COMING_SOON_ITEMS.map((label) => (
        <div
          key={label}
          aria-disabled="true"
          className="flex items-center justify-between gap-2 rounded-token-sm px-3 py-2 text-sm text-foreground opacity-60"
        >
          <span>{label}</span>
          <span className="rounded-token-sm border border-border px-1.5 py-0.5 text-xs">
            Coming soon
          </span>
        </div>
      ))}
    </nav>
  );
}

function LogoutButton() {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/sign-out", { method: "POST" });
    } finally {
      window.localStorage.clear();
      window.sessionStorage.clear();
      router.push("/");
      router.refresh();
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleLogout()}
      disabled={loggingOut}
      className="focus-ring flex cursor-pointer items-center gap-2 rounded-token-sm border-t border-border pt-4 text-left text-sm font-medium text-foreground underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
    >
      <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{loggingOut ? "Logging out..." : "Log out"}</span>
    </button>
  );
}

function SidebarContent({ onClose }: { onClose?: () => void }) {
  return (
    <div className="flex h-full flex-col justify-between gap-6 p-4">
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="focus-ring rounded-token-sm px-1 py-0.5 text-lg font-bold tracking-tight text-foreground"
          >
            CareerLift
          </Link>
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sidebar"
              className="focus-ring inline-flex items-center justify-center rounded-token-sm border border-border bg-background p-1.5 text-foreground md:hidden"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
        <SidebarNav onClose={onClose} />
      </div>
      <LogoutButton />
    </div>
  );
}

function MobileHeaderBar({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return (
    <div className="flex items-center justify-between border-b border-border bg-background px-4 py-3 md:hidden">
      <Link
        href="/"
        className="focus-ring rounded-token-sm px-1 py-0.5 text-base font-bold tracking-tight text-foreground"
      >
        CareerLift
      </Link>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls="mobile-dashboard-sidebar"
        aria-label={open ? "Close menu" : "Open menu"}
        className="focus-ring inline-flex items-center justify-center rounded-token-sm border border-border bg-background p-2 text-foreground"
      >
        {open ? (
          <X className="h-5 w-5" aria-hidden="true" />
        ) : (
          <Menu className="h-5 w-5" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

export function DashboardSidebar() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  return (
    <>
      <MobileHeaderBar open={open} onToggle={() => setOpen((current) => !current)} />
      {open ? (
        <div
          id="mobile-dashboard-sidebar"
          className="border-b border-border bg-background md:hidden"
        >
          <SidebarContent onClose={() => setOpen(false)} />
        </div>
      ) : null}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-background md:block">
        <SidebarContent />
      </aside>
    </>
  );
}
