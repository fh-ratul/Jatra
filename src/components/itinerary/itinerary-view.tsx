"use client";

import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  Ban,
  CalendarPlus,
  MapPin,
  MoreHorizontal,
  Pencil,
  Plus,
  StickyNote,
  Ticket,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ItemStatusBadge, ToneBadge } from "@/components/shared/badges";
import { ItemFormDialog, type ItemFormValues } from "@/components/itinerary/item-form-dialog";
import { RailDot } from "@/components/itinerary/rail";
import { api } from "@/lib/api";
import { formatLongDate, formatTime, tripDayDate } from "@/lib/format";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import type { ItineraryItemView } from "@/lib/view-types";

type Editing = { mode: "add"; day: number } | { mode: "edit"; item: ItineraryItemView } | null;

function sortItems(items: ItineraryItemView[]) {
  return [...items].sort((a, b) => a.day - b.day || a.position - b.position || a.startTime.localeCompare(b.startTime));
}

export function ItineraryView({
  tripId,
  tripStart,
  dayCount,
  canEdit,
  items: unsorted,
  bookedItemIds = [],
}: {
  tripId: string;
  tripStart: string;
  dayCount: number;
  canEdit: boolean;
  items: ItineraryItemView[];
  /** Stops a standing booking added: changed through the booking, not edited here. */
  bookedItemIds?: string[];
}) {
  const items = sortItems(unsorted);
  const [editing, setEditing] = useState<Editing>(null);
  const { run, pending } = useAction();
  const base = `/api/trips/${tripId}/items`;

  function move(item: ItineraryItemView, direction: -1 | 1) {
    const ids = items.filter((i) => i.day === item.day).map((i) => i.id);
    const index = ids.indexOf(item.id);
    const target = index + direction;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    void run(() => api(`${base}/reorder`, { body: { day: item.day, itemIds: ids } }), { success: "Order updated" });
  }

  async function save(values: ItemFormValues) {
    const result =
      editing?.mode === "edit"
        ? await run(() => api(`${base}/${editing.item.id}`, { method: "PATCH", body: values }), { success: "Stop updated" })
        : await run(() => api(base, { body: values }), { success: `Added “${values.title}”` });
    if (result !== undefined) setEditing(null);
  }

  function setStatus(item: ItineraryItemView, status: "PLANNED" | "CANCELLED") {
    void run(() => api(`${base}/${item.id}`, { method: "PATCH", body: { status } }), {
      success: status === "CANCELLED" ? "Stop cancelled" : "Stop restored",
    });
  }

  function remove(item: ItineraryItemView) {
    void run(() => api(`${base}/${item.id}`, { method: "DELETE" }), { success: `Deleted “${item.title}”` });
  }

  return (
    <div className={cn("space-y-10 transition-opacity duration-200", pending && "opacity-70")} aria-busy={pending}>
      {Array.from({ length: dayCount }, (_, d) => d + 1).map((day) => {
        const dayItems = items.filter((i) => i.day === day);
        return (
          <section
            key={day}
            aria-labelledby={`day-${day}`}
            className="grid gap-4 md:grid-cols-[176px_1fr] md:gap-8"
          >
            <header className="flex items-end justify-between gap-3 md:flex-col md:items-start md:justify-start md:pt-3">
              <div>
                <h2 id={`day-${day}`} className="font-display text-[40px] leading-none">
                  Day {day}
                </h2>
                <p className="eyebrow mt-2.5">
                  {formatLongDate(tripDayDate(tripStart, day))} · {dayItems.length} {dayItems.length === 1 ? "stop" : "stops"}
                </p>
              </div>
              {canEdit ? (
                <Button variant="outline" size="sm" className="md:mt-2" onClick={() => setEditing({ mode: "add", day })}>
                  <Plus /> Add stop
                </Button>
              ) : null}
            </header>

            {dayItems.length === 0 ? (
              <div className="flex items-center gap-2 rounded-2xl border border-dashed px-5 py-8 text-sm text-muted-foreground">
                <CalendarPlus className="size-4" strokeWidth={1.75} /> Nothing planned yet
              </div>
            ) : (
              <ol className="relative overflow-hidden rounded-2xl border bg-card">
                {/* The route rail: one dotted line through the day's stops */}
                <span
                  aria-hidden="true"
                  className="absolute top-7 bottom-7 left-[105px] border-l-2 border-dashed border-foreground/20 sm:left-[113px]"
                />
                {dayItems.map((item, index) => {
                  const cancelled = item.status === "CANCELLED";
                  const affected = item.status === "AFFECTED";
                  const booked = bookedItemIds.includes(item.id);
                  return (
                    <li
                      key={item.id}
                      className={cn(
                        "relative grid grid-cols-[4rem_20px_1fr_auto] items-start gap-3 px-5 py-4 sm:grid-cols-[4.5rem_20px_1fr_auto] transition-colors duration-150 hover:bg-muted/50",
                        index > 0 && "border-t border-border/70",
                        affected && "bg-warning/45 hover:bg-warning/60",
                      )}
                    >
                      <span className="pt-0.5 font-mono text-xs whitespace-nowrap tabular-nums text-muted-foreground sm:text-[13px]">{formatTime(item.startTime)}</span>
                      <span className="flex justify-center pt-1.5">
                        {/* The day's last planned stop is its destination: the landing's orange pin. */}
                        <RailDot
                          status={item.status}
                          className={cn(index === dayItems.length - 1 && item.status === "PLANNED" && "border-route bg-route")}
                        />
                      </span>
                      <div className={cn("min-w-0 space-y-1", cancelled && "text-muted-foreground")}>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className={cn("font-semibold tracking-[-0.01em]", cancelled && "line-through")}>{item.title}</p>
                          <ItemStatusBadge status={item.status} />
                          {booked ? <ToneBadge t="green">Booked</ToneBadge> : null}
                        </div>
                        <p className="flex items-center gap-1 text-sm text-muted-foreground">
                          <MapPin className="size-3.5 shrink-0" strokeWidth={1.75} /> {item.location}
                        </p>
                        {item.notes ? (
                          <p className="flex items-start gap-1 text-sm text-muted-foreground">
                            <StickyNote className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.75} /> {item.notes}
                          </p>
                        ) : null}
                        {affected && item.openProposalId ? (
                          <Link
                            href={`/trips/${tripId}?tab=proposals`}
                            className="inline-block text-sm font-medium text-warning-foreground underline-offset-4 hover:underline"
                          >
                            A new time is up for a vote
                          </Link>
                        ) : null}
                        {affected && booked ? (
                          <Link
                            href={`/trips/${tripId}?tab=book`}
                            className="inline-block text-sm font-medium text-warning-foreground underline-offset-4 hover:underline"
                          >
                            The operator called this off. Manage the booking
                          </Link>
                        ) : null}
                      </div>
                      {canEdit ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${item.title}`} />}
                          >
                            <MoreHorizontal />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
                            {booked ? (
                              <DropdownMenuItem render={<Link href={`/trips/${tripId}?tab=book`} />}>
                                <Ticket /> Manage booking
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem onClick={() => setEditing({ mode: "edit", item })}>
                                <Pencil /> Edit
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem disabled={index === 0} onClick={() => move(item, -1)}>
                              <ArrowUp /> Move up
                            </DropdownMenuItem>
                            <DropdownMenuItem disabled={index === dayItems.length - 1} onClick={() => move(item, 1)}>
                              <ArrowDown /> Move down
                            </DropdownMenuItem>
                            {booked ? null : (
                              <>
                                <DropdownMenuItem onClick={() => setStatus(item, cancelled ? "PLANNED" : "CANCELLED")}>
                                  <Ban /> {cancelled ? "Restore" : "Cancel stop"}
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem variant="destructive" onClick={() => remove(item)}>
                                  <Trash2 /> Delete
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : (
                        <span />
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        );
      })}

      {editing ? (
        <ItemFormDialog
          key={editing.mode === "edit" ? editing.item.id : `add-${editing.day}`}
          open
          onOpenChange={(open) => !open && setEditing(null)}
          tripStart={tripStart}
          dayCount={dayCount}
          initial={editing.mode === "edit" ? editing.item : { day: editing.day }}
          onSave={save}
          pending={pending}
        />
      ) : null}
    </div>
  );
}
