"use client";

import { AlertTriangle, Users } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { ToneBadge } from "@/components/shared/badges";
import { api, errorMessage } from "@/lib/api";
import { formatBDT, formatDhakaDateTime, listingCopy, plural } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ListingView, SlotBookingView, SlotView } from "@/lib/view-types";

type State = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; bookings: SlotBookingView[] };

/** Who booked one slot. Loaded when opened, so the slot list stays one request. */
export function SlotBookingsDialog({ listing, slot, label }: { listing: ListingView; slot: SlotView; label: string }) {
  const copy = listingCopy[listing.type];
  const [state, setState] = useState<State>({ status: "loading" });

  function load() {
    setState({ status: "loading" });
    api<SlotBookingView[]>(`/api/operator/listings/${listing.id}/slots/${slot.id}/bookings`).then(
      (bookings) => setState({ status: "ready", bookings }),
      (error: unknown) => setState({ status: "error", message: errorMessage(error) }),
    );
  }

  return (
    <Dialog onOpenChange={(open) => (open ? load() : null)}>
      <DialogTrigger
        render={
          <Button variant="ghost" size="sm" className="h-8 gap-1.5 px-2 text-sm tabular-nums" aria-label={`Bookings for ${label}`} />
        }
      >
        <Users /> {slot.booked}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Bookings</DialogTitle>
          <DialogDescription>
            {label.replace(/^the /, "The ")}. Travellers pay you directly; Jatra doesn&apos;t take payments
          </DialogDescription>
        </DialogHeader>
        <div aria-live="polite" aria-busy={state.status === "loading"}>
          {state.status === "loading" ? (
            <div className="space-y-2" aria-label="Loading bookings">
              <Skeleton className="h-12 w-full rounded-lg" />
              <Skeleton className="h-12 w-full rounded-lg" />
            </div>
          ) : state.status === "error" ? (
            <p className="flex items-center gap-2 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
              <AlertTriangle className="size-4 shrink-0" /> {state.message}
            </p>
          ) : state.bookings.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nobody has booked it</p>
          ) : (
            <ul className="divide-y rounded-lg border">
              {state.bookings.map((b) => {
                const cancelled = b.status === "CANCELLED";
                return (
                  <li key={b.id} className={cn("flex items-center gap-3 px-3 py-2.5 text-sm", cancelled && "text-muted-foreground")}>
                    <div className="min-w-0 flex-1">
                      <p className={cn("font-medium", cancelled && "line-through")}>{b.bookedByName}</p>
                      <p className="text-muted-foreground">
                        Booked {formatDhakaDateTime(b.createdAt)}
                        {b.cancelledAt ? ` · cancelled ${formatDhakaDateTime(b.cancelledAt)}` : ""}
                      </p>
                    </div>
                    {cancelled ? <ToneBadge t="neutral">Cancelled</ToneBadge> : null}
                    <div className="text-right tabular-nums">
                      <p>{plural(b.quantity, copy.capacityNoun)}</p>
                      <p className="text-muted-foreground">{formatBDT(b.total)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
