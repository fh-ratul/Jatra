"use client";

import { Minus, Plus, Ticket } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FieldMessage } from "@/components/shared/field-message";
import { api } from "@/lib/api";
import { equalSplit } from "@/lib/domain/splits";
import { formatBDT, formatDuration, formatTime, listingCopy, plural } from "@/lib/format";
import { useAction } from "@/lib/use-action";
import type { BookingView, OfferView, Person } from "@/lib/view-types";

/** Same cap as the API: bigger groups book twice. */
const MAX_PLACES = 20;

/**
 * Book places on one offer for the group. The API reserves them, adds the stop to the itinerary
 * and the cost to expenses (paid by you, split equally among the people ticked), all at once.
 */
export function BookDialog({
  tripId,
  offer,
  members,
  meId,
  onBooked,
}: {
  tripId: string;
  offer: OfferView;
  members: Person[];
  meId: string;
  onBooked: () => void;
}) {
  const copy = listingCopy[offer.type];
  const max = Math.min(offer.seatsLeft, MAX_PLACES);
  const { run, pending } = useAction();
  const [open, setOpen] = useState(false);
  const [quantity, setQuantity] = useState(Math.min(members.length, max));
  const [sharing, setSharing] = useState<string[]>(members.map((m) => m.id));
  const [checked, setChecked] = useState(false);

  const total = offer.price * quantity;
  const free = total === 0;
  const shares = new Map(equalSplit(total, sharing).map((s) => [s.userId, s.amount]));
  const noOne = !free && sharing.length === 0;
  const places = plural(quantity, copy.capacityNoun);

  function reset() {
    setQuantity(Math.min(members.length, max));
    setSharing(members.map((m) => m.id));
    setChecked(false);
  }

  async function book(event: React.FormEvent) {
    event.preventDefault();
    setChecked(true);
    if (noOne) return;
    const booked = await run(
      () =>
        api<BookingView>(`/api/trips/${tripId}/bookings`, {
          body: { slotId: offer.slotId, quantity, ...(free ? {} : { participantIds: sharing }) },
        }),
      { success: (b) => `Booked. It's on day ${b.day}${free ? "" : " and in expenses"}` },
    );
    if (!booked) return;
    setOpen(false);
    reset();
    onBooked();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger render={<Button size="sm" className="h-8" />}>Book</DialogTrigger>
      <DialogContent>
        <form onSubmit={book} noValidate className="space-y-5">
          <DialogHeader>
            <DialogTitle>{offer.title}</DialogTitle>
            <DialogDescription>
              {offer.operatorName} · Day {offer.day}, {formatTime(offer.time)}
              {offer.durationMinutes ? ` · ${formatDuration(offer.durationMinutes)}` : ""}
              {offer.fromPlace ? ` · ${offer.fromPlace} → ${offer.place}` : ` · ${offer.place}`}
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p id="book-quantity-label" className="text-sm font-medium">
                {copy.capacityNoun[1].replace(/^./, (c) => c.toUpperCase())}
              </p>
              <p className="text-sm text-muted-foreground">
                {formatBDT(offer.price)} / {copy.unit} · {plural(offer.seatsLeft, copy.capacityNoun)} left
              </p>
            </div>
            <div className="flex items-center gap-1" role="group" aria-labelledby="book-quantity-label">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label="One fewer"
                disabled={quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                <Minus />
              </Button>
              <output aria-live="polite" className="w-9 text-center font-semibold tabular-nums">
                {quantity}
              </output>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label="One more"
                disabled={quantity >= max}
                onClick={() => setQuantity((q) => Math.min(max, q + 1))}
              >
                <Plus />
              </Button>
            </div>
          </div>

          {free ? null : (
            <fieldset className="space-y-2" aria-describedby="book-share-message">
              <legend className="text-sm font-medium">Who shares the cost</legend>
              <ul className="divide-y rounded-lg border">
                {members.map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        className="size-4 accent-[var(--primary)]"
                        checked={sharing.includes(m.id)}
                        onChange={(e) =>
                          setSharing((ids) => (e.target.checked ? [...ids, m.id] : ids.filter((id) => id !== m.id)))
                        }
                      />
                      {m.id === meId ? `${m.name} (you)` : m.name}
                    </label>
                    <span className="tabular-nums text-muted-foreground">
                      {shares.has(m.id) ? formatBDT(shares.get(m.id) ?? 0) : "—"}
                    </span>
                  </li>
                ))}
              </ul>
              {checked && noOne ? (
                <FieldMessage id="book-share-message" tone="error">
                  Pick at least one person to share it
                </FieldMessage>
              ) : (
                <span id="book-share-message" hidden />
              )}
            </fieldset>
          )}

          <div className="space-y-1 rounded-xl bg-muted/60 px-4 py-3 text-sm">
            <p className="flex justify-between gap-3 tabular-nums">
              <span>
                {places} × {formatBDT(offer.price)}
              </span>
              <span className="font-medium">{formatBDT(total)}</span>
            </p>
            <p className="text-muted-foreground">
              No payment through Jatra: you pay {offer.operatorName} directly. It&apos;s added to day {offer.day}
              {free ? "" : " and to expenses, paid by you"}.
            </p>
          </div>

          <DialogFooter>
            <Button type="submit" disabled={pending}>
              <Ticket /> {pending ? "Booking…" : `Book ${places}`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
