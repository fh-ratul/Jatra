"use client";

import Link from "next/link";
import { Bell, BellOff, CalendarClock, CloudRain, HandCoins, Receipt, Store, Ticket, UserPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { api } from "@/lib/api";
import { addDaysToDate, dhakaDate, formatLongDate, formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { NotificationType, NotificationView } from "@/lib/view-types";

const typeIcon: Record<NotificationType, typeof CloudRain> = {
  DISRUPTION: CloudRain,
  PROPOSAL: CalendarClock,
  MEMBER: UserPlus,
  EXPENSE: Receipt,
  SETTLEMENT: HandCoins,
  PROVIDER: Store,
  BOOKING: Ticket,
};

/** A colour per kind, so a long list scans at a glance. Marigold stays for disruptions. */
const typeTone: Record<NotificationType, string> = {
  DISRUPTION: "bg-warning text-warning-foreground",
  PROPOSAL: "bg-route-soft text-route-ink",
  BOOKING: "bg-success text-success-foreground",
  EXPENSE: "bg-[#d9e1e8] text-[#334862]",
  SETTLEMENT: "bg-[#d9e1e8] text-[#334862]",
  MEMBER: "bg-muted text-muted-foreground",
  PROVIDER: "bg-muted text-muted-foreground",
};

/** Today, Yesterday, then one group per earlier Dhaka date, newest first (the list comes sorted). */
function byDay(items: NotificationView[], now: string) {
  const today = dhakaDate(now);
  const yesterday = addDaysToDate(today, -1);
  const groups: { label: string; items: NotificationView[] }[] = [];
  for (const n of items) {
    const day = dhakaDate(n.createdAt);
    const label = day === today ? "Today" : day === yesterday ? "Yesterday" : formatLongDate(day).replace(",", "");
    const last = groups.at(-1);
    if (last?.label === label) last.items.push(n);
    else groups.push({ label, items: [n] });
  }
  return groups;
}

export function NotificationList({ initial, now }: { initial: NotificationView[]; now: string }) {
  const [items, setItems] = useState(initial);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const unread = items.filter((n) => !n.read).length;
  const shown = filter === "unread" ? items.filter((n) => !n.read) : items;

  // Optimistic: the list updates at once, the request saves it in the background.
  function markRead(id: string) {
    setItems((all) => all.map((n) => (n.id === id ? { ...n, read: true } : n)));
    void api(`/api/notifications/${id}`, { method: "PATCH" }).catch(() => toast.error("Couldn't mark it as read"));
  }

  function markAll() {
    setItems((all) => all.map((n) => ({ ...n, read: true })));
    void api("/api/notifications/read-all", { method: "POST" }).catch(() => toast.error("Couldn't mark them as read"));
  }

  return (
    <section className="overflow-hidden rounded-2xl border bg-card">
      <div className="flex items-center justify-between gap-3 border-b px-5 py-3">
        <div className="inline-flex rounded-full bg-muted p-[3px]" role="tablist" aria-label="Filter">
          {(["all", "unread"] as const).map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-full px-3.5 py-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
                filter === f && "bg-ink text-ink-foreground hover:text-ink-foreground",
              )}
            >
              {f === "all" ? "All" : `Unread (${unread})`}
            </button>
          ))}
        </div>
        <Button
          variant="ghost"
          size="sm"
          disabled={unread === 0}
          onClick={markAll}
        >
          Mark all read
        </Button>
      </div>

      {shown.length === 0 ? (
        <div className="p-4">
          <EmptyState
            icon={BellOff}
            title={filter === "unread" ? "No unread notifications" : "No notifications yet"}
            description="Disruptions, votes, expenses and new members show up here"
          />
        </div>
      ) : (
        byDay(shown, now).map((group) => (
          <div key={group.label} className="border-b last:border-b-0">
            <h2 className="eyebrow border-b bg-muted/40 px-5 py-2">{group.label}</h2>
            <ul className="divide-y">
              {group.items.map((n) => {
                // A type the API added after this build still renders, with a plain bell.
                const Icon = typeIcon[n.type] ?? Bell;
                return (
                  <li key={n.id} className={cn("relative flex items-start gap-3 px-5 py-4", !n.read && "bg-route-soft/40")}>
                    {!n.read ? <span aria-hidden="true" className="absolute top-1/2 left-0 h-8 w-[3px] -translate-y-1/2 rounded-r-full bg-route" /> : null}
                    <span
                      className={cn(
                        "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full",
                        typeTone[n.type] ?? "bg-muted text-muted-foreground",
                      )}
                    >
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      {n.link ? (
                        <Link
                          href={n.link}
                          onClick={() => markRead(n.id)}
                          className={cn("block hover:underline", n.read ? "text-muted-foreground" : "font-medium")}
                        >
                          {n.message}
                        </Link>
                      ) : (
                        <p className={cn(n.read ? "text-muted-foreground" : "font-medium")}>{n.message}</p>
                      )}
                      <p className="text-xs text-muted-foreground">{formatRelative(n.createdAt, new Date(now))}</p>
                    </div>
                    {!n.read ? (
                      <Button variant="ghost" size="xs" onClick={() => markRead(n.id)}>
                        Mark read
                      </Button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>
        ))
      )}
    </section>
  );
}
