"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { useEffect, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { api } from "@/lib/api";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { NotificationView } from "@/lib/view-types";

type Feed = { items: NotificationView[]; unreadCount: number };

const POLL_MS = 30_000;

/** Bell with unread count. Server-rendered first, then polls so new disruptions show up without a reload. */
export function NotificationBell({ initial, now: serverNow }: { initial: Feed; now: string }) {
  const [feed, setFeed] = useState(initial);
  const [now, setNow] = useState(() => new Date(serverNow));

  useEffect(() => {
    let cancelled = false;
    async function refresh() {
      if (document.visibilityState !== "visible") return;
      try {
        const next = await api<Feed>("/api/notifications?limit=6");
        if (!cancelled) {
          setFeed(next);
          setNow(new Date());
        }
      } catch {
        // Offline or signed out: keep showing what we have.
      }
    }
    const timer = window.setInterval(refresh, POLL_MS);
    window.addEventListener("focus", refresh);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  function markRead(id: string) {
    setFeed((f) => ({
      items: f.items.map((n) => (n.id === id ? { ...n, read: true } : n)),
      unreadCount: Math.max(0, f.unreadCount - (f.items.find((n) => n.id === id && !n.read) ? 1 : 0)),
    }));
    void api(`/api/notifications/${id}`, { method: "PATCH" }).catch(() => undefined);
  }

  function markAll() {
    setFeed((f) => ({ items: f.items.map((n) => ({ ...n, read: true })), unreadCount: 0 }));
    void api("/api/notifications/read-all", { method: "POST" }).catch(() => undefined);
  }

  const { unreadCount: unread } = feed;
  const latest = feed.items.slice(0, 5);

  return (
    <Popover>
      <PopoverTrigger
        className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "relative")}
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
      >
        <Bell />
        {unread > 0 ? (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-medium text-accent-foreground tabular-nums ring-2 ring-background">
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 gap-0 p-0">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <p className="text-sm font-medium">Notifications</p>
          {unread > 0 ? (
            <button type="button" className="text-xs text-accent hover:underline" onClick={markAll}>
              Mark all read
            </button>
          ) : null}
        </div>
        <ul className="max-h-80 divide-y overflow-y-auto">
          {latest.length === 0 ? (
            <li className="px-3 py-6 text-center text-sm text-muted-foreground">You&apos;re all caught up</li>
          ) : (
            latest.map((n) => (
              <li key={n.id}>
                <Link
                  href={n.link ?? "/notifications"}
                  onClick={() => !n.read && markRead(n.id)}
                  className="flex gap-2.5 px-3 py-2.5 text-sm transition-colors hover:bg-muted"
                >
                  <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-accent")} />
                  <span className="space-y-0.5">
                    <span className={cn("block leading-snug", n.read && "text-muted-foreground")}>{n.message}</span>
                    <span className="block text-xs text-muted-foreground">{formatRelative(n.createdAt, now)}</span>
                  </span>
                </Link>
              </li>
            ))
          )}
        </ul>
        <Link
          href="/notifications"
          className="block border-t px-3 py-2 text-center text-sm text-accent transition-colors hover:bg-muted"
        >
          See all notifications
        </Link>
      </PopoverContent>
    </Popover>
  );
}
