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
import { ItemStatusBadge } from "@/components/shared/badges";
import { ItemFormDialog, type ItemFormValues } from "@/components/itinerary/item-form-dialog";
import { RailDot } from "@/components/itinerary/rail";
import { formatLongDate, formatTime, tripDayDate } from "@/lib/format";
import { previewSave } from "@/lib/preview";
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
  initialItems,
}: {
  tripId: string;
  tripStart: string;
  dayCount: number;
  canEdit: boolean;
  initialItems: ItineraryItemView[];
}) {
  const [items, setItems] = useState(() => sortItems(initialItems));
  const [editing, setEditing] = useState<Editing>(null);

  function move(item: ItineraryItemView, direction: -1 | 1) {
    const dayItems = items.filter((i) => i.day === item.day);
    const index = dayItems.findIndex((i) => i.id === item.id);
    const swap = dayItems[index + direction];
    if (!swap) return;
    setItems((all) =>
      sortItems(
        all.map((i) =>
          i.id === item.id ? { ...i, position: swap.position } : i.id === swap.id ? { ...i, position: item.position } : i,
        ),
      ),
    );
    previewSave("Order updated");
  }

  function save(values: ItemFormValues) {
    if (editing?.mode === "edit") {
      setItems((all) => sortItems(all.map((i) => (i.id === editing.item.id ? { ...i, ...values } : i))));
      previewSave("Stop updated");
    } else {
      const position = items.filter((i) => i.day === values.day).length;
      setItems((all) =>
        sortItems([
          ...all,
          { ...values, id: `tmp-${Date.now()}`, position, status: "PLANNED", openProposalId: null },
        ]),
      );
      previewSave(`Added “${values.title}”`);
    }
    setEditing(null);
  }

  function setStatus(item: ItineraryItemView, status: ItineraryItemView["status"]) {
    setItems((all) => all.map((i) => (i.id === item.id ? { ...i, status } : i)));
    previewSave(status === "CANCELLED" ? "Stop cancelled" : "Stop restored");
  }

  function remove(item: ItineraryItemView) {
    setItems((all) => all.filter((i) => i.id !== item.id));
    previewSave(`Deleted “${item.title}”`);
  }

  return (
    <div className="space-y-10">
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
                <h2 id={`day-${day}`} className="font-display text-[32px] leading-none">
                  Day {day}
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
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
                  className="absolute top-7 bottom-7 left-[97px] border-l-2 border-dotted border-foreground/15 sm:left-[113px]"
                />
                {dayItems.map((item, index) => {
                  const cancelled = item.status === "CANCELLED";
                  const affected = item.status === "AFFECTED";
                  return (
                    <li
                      key={item.id}
                      className={cn(
                        "relative grid grid-cols-[3.5rem_20px_1fr_auto] items-start gap-3 px-5 py-4 sm:grid-cols-[4.5rem_20px_1fr_auto] transition-colors duration-150 hover:bg-muted/50",
                        index > 0 && "border-t border-border/70",
                        affected && "bg-warning/45 hover:bg-warning/60",
                      )}
                    >
                      <span className="pt-px text-sm tabular-nums text-muted-foreground">{formatTime(item.startTime)}</span>
                      <span className="flex justify-center pt-1.5">
                        <RailDot status={item.status} />
                      </span>
                      <div className={cn("min-w-0 space-y-1", cancelled && "text-muted-foreground")}>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className={cn("font-medium", cancelled && "line-through")}>{item.title}</p>
                          <ItemStatusBadge status={item.status} />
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
                      </div>
                      {canEdit ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${item.title}`} />}
                          >
                            <MoreHorizontal />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuItem onClick={() => setEditing({ mode: "edit", item })}>
                              <Pencil /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem disabled={index === 0} onClick={() => move(item, -1)}>
                              <ArrowUp /> Move up
                            </DropdownMenuItem>
                            <DropdownMenuItem disabled={index === dayItems.length - 1} onClick={() => move(item, 1)}>
                              <ArrowDown /> Move down
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setStatus(item, cancelled ? "PLANNED" : "CANCELLED")}>
                              <Ban /> {cancelled ? "Restore" : "Cancel stop"}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem variant="destructive" onClick={() => remove(item)}>
                              <Trash2 /> Delete
                            </DropdownMenuItem>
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
        />
      ) : null}
    </div>
  );
}
