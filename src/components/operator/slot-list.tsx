"use client";

import { Ban, MoreHorizontal, Pencil } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFieldMessages } from "@/components/shared/use-field-messages";
import { ToneBadge } from "@/components/shared/badges";
import { SlotBookingsDialog } from "@/components/operator/slot-bookings-dialog";
import { api, fieldErrors } from "@/lib/api";
import { CAPACITY_MAX, PRICE_MAX } from "@/lib/domain/listing-limits";
import { dhakaDate, formatBDT, formatDhakaTime, formatLongDate, listingCopy, plural } from "@/lib/format";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import type { ListingView, SlotView } from "@/lib/view-types";

type Copy = (typeof listingCopy)[keyof typeof listingCopy];
type DialogState = { open: boolean; slot?: SlotView; key: number };

function slotLabel(slot: SlotView, copy: Copy) {
  return `the ${formatDhakaTime(slot.startsAt)} ${copy.slotNoun[0]} on ${formatLongDate(dhakaDate(slot.startsAt))}`;
}

/** Seats left as text and a thin bar of how full it is. */
function Fill({ slot, copy }: { slot: SlotView; copy: Copy }) {
  const full = slot.seatsLeft === 0;
  const share = slot.capacity ? Math.min(1, slot.booked / slot.capacity) : 0;
  return (
    <div className="min-w-0 space-y-1">
      <p className="text-sm tabular-nums">
        {full ? <span className="font-medium">Full</span> : <>{plural(slot.seatsLeft, copy.capacityNoun)} left</>}
        <span className="text-muted-foreground"> of {slot.capacity}</span>
      </p>
      <div className="h-1 w-28 overflow-hidden rounded-full bg-raised" aria-hidden="true">
        <div className="h-full rounded-full bg-accent" style={{ width: `${share * 100}%` }} />
      </div>
    </div>
  );
}

function ChangeSlotDialog({
  state,
  listing,
  onClose,
}: {
  state: DialogState;
  listing: ListingView;
  onClose: () => void;
}) {
  const { run, pending } = useAction();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const copy = listingCopy[listing.type];
  const slot = state.slot;
  const booked = slot?.booked ?? 0;
  const checks = useFieldMessages({
    price: { valueMissing: `Set a price per ${copy.unit}`, money: true },
    capacity: {
      valueMissing: `How many ${copy.capacityNoun[1]}?`,
      ...(booked > 0 ? { rangeUnderflow: `${plural(booked, copy.capacityNoun)} already booked, so at least ${booked}` } : {}),
    },
  });

  function close() {
    checks.reset();
    setErrors({});
    onClose();
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!slot || !checks.guard()) return;
    const form = new FormData(event.currentTarget);
    const capacity = Number(form.get("capacity"));
    const price = Number(form.get("price"));
    const body = {
      ...(capacity !== slot.capacity ? { capacity } : {}),
      ...(price !== slot.price ? { price } : {}),
    };
    if (Object.keys(body).length === 0) return close();
    setErrors({});
    const saved = await run(
      () => api<SlotView>(`/api/operator/listings/${listing.id}/slots/${slot.id}`, { method: "PATCH", body }),
      { success: "Saved", onError: (e) => setErrors(fieldErrors(e)) },
    );
    if (saved) close();
  }

  return (
    <Dialog
      open={state.open}
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <form key={state.key} {...checks.formProps} onSubmit={onSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Change this {copy.slotNoun[0]}</DialogTitle>
            <DialogDescription>
              {slot ? `Only ${slotLabel(slot, copy)}. ` : ""}
              {slot && slot.booked > 0
                ? `${plural(slot.booked, copy.capacityNoun)} already booked, so it can't go lower than that`
                : "Nobody has booked it yet"}
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="slot-price">Price per {copy.unit} (৳)</Label>
              <Input
                id="slot-price"
                name="price"
                type="number"
                inputMode="numeric"
                required
                min={1}
                max={PRICE_MAX}
                step={1}
                defaultValue={slot?.price}
                {...checks.describe("price")}
                aria-invalid={checks.errors.price || errors.price ? true : undefined}
              />
              {checks.message("price", errors.price)}
            </div>
            <div className="space-y-2">
              <Label htmlFor="slot-capacity">{copy.capacityLabel}</Label>
              <Input
                id="slot-capacity"
                name="capacity"
                type="number"
                inputMode="numeric"
                required
                min={Math.max(1, slot?.booked ?? 1)}
                max={CAPACITY_MAX[listing.type]}
                step={1}
                defaultValue={slot?.capacity}
                {...checks.describe("capacity")}
                aria-invalid={checks.errors.capacity || errors.capacity ? true : undefined}
              />
              {checks.message("capacity", errors.capacity)}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CancelSlotDialog({ state, listing, onClose }: { state: DialogState; listing: ListingView; onClose: () => void }) {
  const { run, pending } = useAction();
  const copy = listingCopy[listing.type];
  const slot = state.slot;
  return (
    <Dialog open={state.open} onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Cancel {slot ? slotLabel(slot, copy) : `this ${copy.slotNoun[0]}`}?</DialogTitle>
          <DialogDescription>
            {slot && slot.booked > 0
              ? `${plural(slot.booked, copy.capacityNoun)} already booked on it. Those groups get a notification and the stop in their plan is flagged. They pay you directly, so sort out any refunds with them. This can't be undone`
              : "Travellers can't book it after this, and it can't be undone"}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Keep it
          </Button>
          <Button
            variant="destructive"
            disabled={pending}
            onClick={async () => {
              if (!slot) return;
              const done = await run(
                () => api<SlotView>(`/api/operator/listings/${listing.id}/slots/${slot.id}/cancel`, { method: "POST" }),
                { success: `Cancelled ${slotLabel(slot, copy)}` },
              );
              if (done) onClose();
            }}
          >
            {pending ? "Cancelling…" : `Cancel ${copy.slotNoun[0]}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * A listing's slots grouped by Dhaka day. Future open slots can be changed (approved operators)
 * or cancelled; past and cancelled ones are shown for the record.
 */
export function SlotList({
  listing,
  slots,
  canSell,
  now,
}: {
  listing: ListingView;
  slots: SlotView[];
  canSell: boolean;
  /** ISO instant from the server, so "past" matches what the API decides. */
  now: string;
}) {
  const [change, setChange] = useState<DialogState>({ open: false, key: 0 });
  const [cancel, setCancel] = useState<DialogState>({ open: false, key: 0 });
  const copy = listingCopy[listing.type];
  const editable = listing.status !== "ARCHIVED";

  const days = new Map<string, SlotView[]>();
  for (const slot of slots) {
    const key = dhakaDate(slot.startsAt);
    days.set(key, [...(days.get(key) ?? []), slot]);
  }

  return (
    <div className="space-y-5">
      {[...days].map(([day, daySlots]) => (
        <section key={day} aria-label={formatLongDate(day)} className="space-y-2">
          <h3 className="text-sm font-medium text-muted-foreground">{formatLongDate(day)}</h3>
          <ul className="divide-y rounded-2xl border bg-card">
            {daySlots.map((slot) => {
              const past = slot.startsAt <= now;
              const cancelled = slot.status === "CANCELLED";
              const actionable = editable && !past && !cancelled;
              return (
                <li
                  key={slot.id}
                  className={cn("flex items-center gap-4 px-4 py-3", (past || cancelled) && "text-muted-foreground")}
                >
                  <p className="w-20 shrink-0 font-medium tabular-nums">{formatDhakaTime(slot.startsAt)}</p>
                  <div className="min-w-0 flex-1">
                    {cancelled ? (
                      <ToneBadge t="neutral">Cancelled</ToneBadge>
                    ) : past ? (
                      <p className="text-sm">Done · {plural(slot.booked, copy.capacityNoun)} booked</p>
                    ) : (
                      <Fill slot={slot} copy={copy} />
                    )}
                  </div>
                  {slot.booked > 0 ? (
                    <SlotBookingsDialog listing={listing} slot={slot} label={slotLabel(slot, copy)} />
                  ) : null}
                  <p className="shrink-0 text-sm tabular-nums">{formatBDT(slot.price)}</p>
                  <div className="w-8 shrink-0">
                    {actionable ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Actions for ${formatDhakaTime(slot.startsAt)} on ${formatLongDate(day)}`}
                            />
                          }
                        >
                          <MoreHorizontal />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52">
                          <DropdownMenuItem
                            disabled={!canSell}
                            onClick={() => setChange((s) => ({ open: true, slot, key: s.key + 1 }))}
                          >
                            <Pencil /> Change price or {copy.capacityNoun[1]}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => setCancel((s) => ({ open: true, slot, key: s.key + 1 }))}
                          >
                            <Ban /> Cancel {copy.slotNoun[0]}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <ChangeSlotDialog state={change} listing={listing} onClose={() => setChange((s) => ({ ...s, open: false }))} />
      <CancelSlotDialog state={cancel} listing={listing} onClose={() => setCancel((s) => ({ ...s, open: false }))} />
    </div>
  );
}
