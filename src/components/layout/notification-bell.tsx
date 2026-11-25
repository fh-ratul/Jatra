"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { NotificationView } from "@/lib/view-types";

export function NotificationBell({ initial, now }: { initial: NotificationView[]; now: string }) {
  const [items, setItems] = useState(initial);
  const unread = items.filter((n) => !n.read).length;
  const latest = items.slice(0, 5);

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
            <button
              type="button"
              className="text-xs text-accent hover:underline"
              onClick={() => setItems((all) => all.map((n) => ({ ...n, read: true })))}
            >
              Mark all read
            </button>
          ) : null}
        </div>
        <ul className="max-h-80 divide-y overflow-y-auto">
          {latest.length === 0 ? (
            <li className="px-3 py-6 text-center text-sm text-muted-foreground">You&apos;re all caught up.</li>
          ) : (
            latest.map((n) => (
              <li key={n.id}>
                <Link
                  href={n.link ?? "/notifications"}
                  onClick={() => setItems((all) => all.map((x) => (x.id === n.id ? { ...x, read: true } : x)))}
                  className="flex gap-2.5 px-3 py-2.5 text-sm hover:bg-muted"
                >
                  <span
                    className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-accent")}
                  />
                  <span className="space-y-0.5">
                    <span className={cn("block leading-snug", n.read && "text-muted-foreground")}>{n.message}</span>
                    <span className="block text-xs text-muted-foreground">
                      {formatRelative(n.createdAt, new Date(now))}
                    </span>
                  </span>
                </Link>
              </li>
            ))
          )}
        </ul>
        <Link href="/notifications" className="block border-t px-3 py-2 text-center text-sm text-accent transition-colors hover:bg-muted">
          See all notifications
        </Link>
      </PopoverContent>
    </Popover>
  );
}
