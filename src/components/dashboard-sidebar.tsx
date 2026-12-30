"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUpRight, LogOut, Menu, Plus, Trash2, X } from "lucide-react";
import { SubscriptionPanel } from "@/components/subscription-panel";

interface ChatListItem {
  id: string;
  title: string;
  updatedAt: string;
}

export const CHATS_UPDATED_EVENT = "careerlift:chats-updated";

function useChatHistory() {
  const [chats, setChats] = useState<ChatListItem[]>([]);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/chats", { cache: "no-store" });
      if (!response.ok) return;
      const data = (await response.json()) as { chats?: ChatListItem[] };
      setChats(data.chats ?? []);
    } catch {
      // Keep the existing list if the transient fetch fails.
    }
  }, []);

  useEffect(() => {
    void refresh();
    const handler = () => void refresh();
    window.addEventListener(CHATS_UPDATED_EVENT, handler);
    return () => window.removeEventListener(CHATS_UPDATED_EVENT, handler);
  }, [refresh]);

  return { chats, refresh };
}

function ChatHistoryRow({
  chat,
  active,
  onSelect,
  onDelete,
}: {
  chat: ChatListItem;
  active: boolean;
  onSelect?: () => void;
  onDelete: (id: string) => void;
}) {
  return (
    <li className="flex items-center gap-1">
      <Link
        href={`/home?chat=${encodeURIComponent(chat.id)}`}
        onClick={onSelect}
        className={`focus-ring min-w-0 flex-1 truncate rounded-token-sm px-2 py-1.5 text-sm ${
          active
            ? "bg-primary font-medium text-primary-foreground"
            : "text-foreground hover:bg-primary hover:text-primary-foreground"
        }`}
      >
        {chat.title}
      </Link>
      <button
        type="button"
        aria-label={`Delete ${chat.title}`}
        onClick={() => onDelete(chat.id)}
        className="focus-ring shrink-0 cursor-pointer rounded-token-sm p-1.5 text-foreground opacity-60 hover:opacity-100"
      >
        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </li>
  );
}

function ChatHistoryList({ onClose }: { onClose?: () => void }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeChatId = searchParams.get("chat");
  const { chats, refresh } = useChatHistory();

  const handleDelete = async (chatId: string) => {
    const response = await fetch(`/api/chats/${encodeURIComponent(chatId)}`, {
      method: "DELETE",
    });
    if (!response.ok) return;
    await refresh();
    if (activeChatId === chatId) router.push("/home");
  };

  if (chats.length === 0) {
    return <p className="px-1 text-sm text-foreground opacity-70">No chats yet.</p>;
  }
  return (
    <ul className="space-y-1">
      {chats.map((chat) => (
        <ChatHistoryRow
          key={chat.id}
          chat={chat}
          active={activeChatId === chat.id}
          onSelect={onClose}
          onDelete={(id) => void handleDelete(id)}
        />
      ))}
    </ul>
  );
}

function SidebarChatControls({ onClose }: { onClose?: () => void }) {
  return (
    <div className="space-y-6">
      <Link
        href="/home"
        onClick={onClose}
        className="focus-ring flex w-full items-center justify-center gap-2 rounded-token-sm border border-primary bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-background hover:text-foreground hover:border-border active:scale-[0.98]"
      >
        <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>New chat</span>
      </Link>
      <section aria-label="Chat history" className="space-y-2">
        <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-foreground">
          Chat history
        </h2>
        <Suspense fallback={<p className="px-1 text-sm text-foreground opacity-70">Loading...</p>}>
          <ChatHistoryList onClose={onClose} />
        </Suspense>
      </section>
    </div>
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
      className="focus-ring flex cursor-pointer items-center gap-2 rounded-token-sm text-left text-sm font-medium text-foreground underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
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
        <SidebarChatControls onClose={onClose} />
      </div>
      <div className="space-y-3 border-t border-border pt-4">
        <SubscriptionPanel />
        <Link
          href="/test-payment"
          onClick={onClose}
          className="focus-ring flex w-full items-center justify-center gap-2 rounded-token-sm border border-border bg-background px-3 py-2 text-sm font-medium text-foreground hover:bg-primary hover:text-primary-foreground active:scale-[0.98]"
        >
          <span>Upgrade plan</span>
          <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </Link>
        <LogoutButton />
      </div>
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
