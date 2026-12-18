"use client";

import { Phone, Ticket, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ToneBadge } from "@/components/shared/badges";
import { api } from "@/lib/api";
import { formatBdPhone, formatBDT, formatTime, listingCopy, plural } from "@/lib/format";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import type { BookingView } from "@/lib/view-types";

/** What the group has booked: standing bookings first, cancelled ones below, quieter. */
export function BookingsList({
  tripId,
  meId,
  bookings,
  onChanged,
}: {
  tripId: string;
  meId: string;
  bookings: BookingView[];
  onChanged: () => void;
}) {
  if (bookings.length === 0) return null;
  const standing = bookings.filter((b) => b.status === "CONFIRMED");
  const cancelled = bookings.filter((b) => b.status === "CANCELLED");

  return (
    <section aria-labelledby="bookings-heading" className="space-y-3">
      <div className="flex items-baseline gap-3">
        <h2 id="bookings-heading" className="text-lg font-bold tracking-[-0.025em]">
          Booked for this trip
        </h2>
        <span className="text-sm text-muted-foreground">
          {standing.length > 0
            ? `${plural(standing.length, ["booking", "bookings"])} · ${formatBDT(standing.reduce((sum, b) => sum + b.total, 0))}`
            : "Nothing booked right now"}
        </span>
      </div>
      {standing.length > 0 ? (
        <ul className="divide-y rounded-2xl border bg-card">
          {standing.map((b) => (
            <BookingRow key={b.id} tripId={tripId} meId={meId} booking={b} onChanged={onChanged} />
          ))}
        </ul>
      ) : null}
      {cancelled.length > 0 ? (
        <details className="group text-sm">
          <summary className="w-fit cursor-pointer rounded-md text-muted-foreground hover:text-foreground">
            {plural(cancelled.length, ["cancelled booking", "cancelled bookings"])}
          </summary>
          <ul className="mt-2 divide-y rounded-2xl border bg-card/60">
            {cancelled.map((b) => (
              <BookingRow key={b.id} tripId={tripId} meId={meId} booking={b} onChanged={onChanged} />
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}

function BookingRow({
  tripId,
  meId,
  booking: b,
  onChanged,
}: {
  tripId: string;
  meId: string;
  booking: BookingView;
  onChanged: () => void;
}) {
  const copy = listingCopy[b.type];
  const cancelled = b.status === "CANCELLED";
  const places = plural(b.quantity, copy.capacityNoun);
  const by = b.bookedBy.id === meId ? "you" : b.bookedBy.name;

  return (
    <li className="grid gap-x-5 gap-y-2 px-5 py-4 sm:grid-cols-[5.5rem_1fr_auto] sm:items-center">
      <div className={cn("flex items-baseline gap-2 sm:block", cancelled && "text-muted-foreground")}>
        <p className="font-semibold tabular-nums">Day {b.day}</p>
        <p className="text-sm tabular-nums text-muted-foreground">{formatTime(b.time)}</p>
      </div>
      <div className={cn("min-w-0 space-y-1", cancelled && "text-muted-foreground")}>
        <div className="flex flex-wrap items-center gap-2">
          <p className={cn("font-medium", cancelled && "line-through")}>{b.title}</p>
          {cancelled ? (
            <ToneBadge t="neutral">Cancelled{b.cancelledByName ? ` by ${b.cancelledByName}` : ""}</ToneBadge>
          ) : b.slotCancelled ? (
            <ToneBadge t="amber">Operator called it off</ToneBadge>
          ) : (
            <ToneBadge t="green">Booked</ToneBadge>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          {places} · {formatBDT(b.total)} · booked by {by}
        </p>
        <p className="flex flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground">
          {b.operatorName}
          {cancelled ? null : (
            <>
              <span aria-hidden="true">·</span>
              <a
                href={`tel:${b.operatorPhone}`}
                className="inline-flex items-center gap-1 rounded-sm text-foreground underline-offset-4 hover:underline"
              >
                <Phone className="size-3.5" strokeWidth={1.75} /> {formatBdPhone(b.operatorPhone)}
              </a>
              <span aria-hidden="true">·</span> pay them directly
            </>
          )}
        </p>
        {b.slotCancelled && !cancelled ? (
          <p className="text-sm text-warning-foreground">
            Cancel it to clear the stop and expense, and sort out any refund with {b.operatorName}
          </p>
        ) : null}
      </div>
      {b.canCancel ? <CancelBooking tripId={tripId} booking={b} places={places} onChanged={onChanged} /> : <span />}
    </li>
  );
}

function CancelBooking({
  tripId,
  booking: b,
  places,
  onChanged,
}: {
  tripId: string;
  booking: BookingView;
  places: string;
  onChanged: () => void;
}) {
  const { run, pending } = useAction();

  async function cancel() {
    const done = await run(() => api<BookingView>(`/api/trips/${tripId}/bookings/${b.id}/cancel`, { method: "POST" }), {
      success: `Cancelled. The ${places} went back to ${b.operatorName}`,
    });
    if (done) onChanged();
  }

  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" size="sm" className="h-8 justify-self-start sm:justify-self-end" disabled={pending} />}>
        <X /> Cancel
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel this booking?</DialogTitle>
          <DialogDescription>
            The {places} on {b.title} go back to {b.operatorName}, and the stop and expense it added are removed. If you
            already paid, sort the refund out with them.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Keep it</DialogClose>
          <DialogClose render={<Button variant="destructive" onClick={cancel} />}>
            <Ticket /> Cancel booking
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
