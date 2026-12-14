"use client";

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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api, fieldErrors } from "@/lib/api";
import { CAPACITY_MAX, DURATION_LIMITS, PRICE_MAX } from "@/lib/domain/listing-limits";
import { formatDuration, listingCopy } from "@/lib/format";
import { useAction } from "@/lib/use-action";
import type { ListingView, PriceStatView, ProviderType } from "@/lib/view-types";
import { PriceHint } from "@/components/operator/price-hint";
import { FieldMessage } from "@/components/shared/field-message";
import { useFieldMessages, type FieldCopy } from "@/components/shared/use-field-messages";

type Field = "title" | "fromPlace" | "place" | "price" | "capacity" | "durationMinutes" | "description";

/** Which API field an input reports to (duration is typed as hours + minutes). */
const fieldOf: Record<string, Field> = { durationHours: "durationMinutes", durationMins: "durationMinutes" };

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <FieldMessage key={message.replace(/\d+/g, "#")} id={id} tone="error">
      {message}
    </FieldMessage>
  );
}

/** Wording for the browser's checks, by input name, in this operator's terms. */
function fieldCopy(type: ProviderType): FieldCopy {
  const copy = listingCopy[type];
  return {
    title: { valueMissing: "Give it a title travellers will recognise" },
    fromPlace: { valueMissing: "Where does it leave from?" },
    place: { valueMissing: type === "TRANSPORT" ? "Where does it go?" : "Where is it?" },
    price: { valueMissing: `Set a price per ${copy.unit}`, money: true },
    capacity: { valueMissing: `How many ${copy.capacityNoun[1]}?` },
  };
}

/** aria wiring for an input whose error lives in `<FieldError id={`${id}-error`}>`. */
function invalid(id: string, message?: string) {
  return message ? { "aria-invalid": true as const, "aria-describedby": `${id}-error` } : {};
}

function minutesFrom(form: FormData): number | null {
  const h = String(form.get("durationHours") ?? "").trim();
  const m = String(form.get("durationMins") ?? "").trim();
  if (!h && !m) return null;
  return Number(h || 0) * 60 + Number(m || 0);
}

/**
 * Add a listing (no `listing`) or edit one. Errors from the API are shown next to their field.
 * Give it a new key per opening so the fields start from `listing` (or empty).
 */
export function ListingFormDialog({
  open,
  onOpenChange,
  type,
  listing,
  prices = [],
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: ProviderType;
  listing?: ListingView;
  /** Fair-price stats in this operator's category, for the price hint. */
  prices?: PriceStatView[];
}) {
  const { run, pending } = useAction();
  // Watched for the price hint; the inputs themselves stay uncontrolled.
  const [watched, setWatched] = useState({
    fromPlace: listing?.fromPlace ?? "",
    place: listing?.place ?? "",
    price: listing?.price ?? 0,
  });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const checks = useFieldMessages(fieldCopy(type));
  // The browser's checks win over the API's (they're about what's in the box right now).
  const shown: Partial<Record<Field, string>> = { ...errors };
  for (const [name, message] of Object.entries(checks.errors)) shown[fieldOf[name] ?? (name as Field)] = message;
  const [minutes, setMinutes] = useState<number | null>(listing?.durationMinutes ?? null);
  const copy = listingCopy[type];
  const editing = listing !== undefined;
  const transport = type === "TRANSPORT";
  const timed = type !== "STAY";

  function clearError(name: string) {
    const field = fieldOf[name] ?? (name as Field);
    // "From" and "To" are checked together (they can't be the same place).
    const fields: Field[] = field === "place" || field === "fromPlace" ? ["place", "fromPlace"] : [field];
    if (!fields.some((f) => errors[f])) return;
    setErrors((current) => {
      const next = { ...current };
      for (const f of fields) delete next[f];
      return next;
    });
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!checks.guard()) return;
    const form = new FormData(event.currentTarget);
    const body = {
      title: String(form.get("title") ?? ""),
      description: String(form.get("description") ?? ""),
      fromPlace: transport ? String(form.get("fromPlace") ?? "") : null,
      place: String(form.get("place") ?? ""),
      price: Number(form.get("price")),
      capacity: Number(form.get("capacity")),
      durationMinutes: timed ? minutesFrom(form) : null,
    };
    setErrors({});
    const saved = await run(
      () =>
        editing
          ? api<ListingView>(`/api/operator/listings/${listing.id}`, { method: "PATCH", body })
          : api<ListingView>("/api/operator/listings", { body }),
      {
        success: editing ? "Listing saved" : "Listing added. Next, give it departure times",
        onError: (error) => setErrors(fieldErrors(error)),
      },
    );
    if (saved) close();
  }

  function close() {
    setErrors({});
    checks.reset();
    onOpenChange(false);
  }

  const limits = timed ? DURATION_LIMITS[type] : null;

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <form
          ref={checks.formProps.ref}
          noValidate
          onSubmit={onSubmit}
          onChange={checks.formProps.onChange}
          onInput={(e) => {
            checks.formProps.onInput();
            const { name, value } = e.target as HTMLInputElement;
            clearError(name);
            if (name === "fromPlace" || name === "place") setWatched((w) => ({ ...w, [name]: value }));
            if (name === "price") setWatched((w) => ({ ...w, price: Number(value) }));
          }}
          className="space-y-4"
        >
          <DialogHeader>
            <DialogTitle>{editing ? "Edit listing" : "Add a listing"}</DialogTitle>
            <DialogDescription>
              {editing
                ? "A new price or capacity applies to times you add from now on; existing ones keep theirs"
                : "One thing travellers can book. You'll add dates and times after saving"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="l-title">Title</Label>
            <Input
              id="l-title"
              name="title"
              required
              minLength={3}
              maxLength={80}
              defaultValue={listing?.title}
              placeholder={copy.titlePlaceholder}
              {...invalid("l-title", shown.title)}
            />
            <FieldError id="l-title-error" message={shown.title} />
          </div>

          <div className={transport ? "grid gap-3 sm:grid-cols-2" : undefined}>
            {transport ? (
              <div className="space-y-2">
                <Label htmlFor="l-from">From</Label>
                <Input
                  id="l-from"
                  name="fromPlace"
                  required
                  maxLength={60}
                  defaultValue={listing?.fromPlace ?? ""}
                  placeholder="Dhaka"
                  {...invalid("l-from", shown.fromPlace)}
                />
                <FieldError id="l-from-error" message={shown.fromPlace} />
              </div>
            ) : null}
            <div className="space-y-2">
              <Label htmlFor="l-place">{copy.placeLabel}</Label>
              <Input
                id="l-place"
                name="place"
                required
                minLength={2}
                maxLength={60}
                defaultValue={listing?.place}
                placeholder={transport ? "Sylhet" : type === "STAY" ? "Srimangal" : "Jaflong"}
                {...invalid("l-place", shown.place)}
              />
              <FieldError id="l-place-error" message={shown.place} />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="l-price">Price per {copy.unit} (৳)</Label>
              <Input
                id="l-price"
                name="price"
                type="number"
                inputMode="numeric"
                required
                min={1}
                max={PRICE_MAX}
                step={1}
                defaultValue={listing?.price}
                placeholder="1450"
                {...invalid("l-price", shown.price)}
              />
              <FieldError id="l-price-error" message={shown.price} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="l-capacity">{copy.capacityLabel}</Label>
              <Input
                id="l-capacity"
                name="capacity"
                type="number"
                inputMode="numeric"
                required
                min={1}
                max={CAPACITY_MAX[type]}
                step={1}
                defaultValue={listing?.capacity}
                placeholder={String(Math.min(36, CAPACITY_MAX[type]))}
                {...invalid("l-capacity", shown.capacity)}
              />
              {shown.capacity ? (
                <FieldError id="l-capacity-error" message={shown.capacity} />
              ) : (
                <p className="text-xs text-muted-foreground">Up to {CAPACITY_MAX[type]}</p>
              )}
            </div>
          </div>

          <PriceHint
            prices={prices}
            places={transport ? [watched.fromPlace, watched.place] : [watched.place]}
            price={watched.price}
          />

          {limits ? (
            <fieldset className="space-y-2">
              <legend className="text-sm leading-none font-medium">Duration</legend>
              <div className="flex items-center gap-2">
                <Input
                  aria-label="Hours"
                  name="durationHours"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={limits.max / 60}
                  step={1}
                  className="w-20"
                  defaultValue={listing?.durationMinutes != null ? Math.floor(listing.durationMinutes / 60) : ""}
                  onChange={(e) => setMinutes(minutesFrom(new FormData(e.currentTarget.form ?? undefined)))}
                  {...invalid("l-duration", shown.durationMinutes)}
                />
                <span className="text-sm text-muted-foreground">h</span>
                <Input
                  aria-label="Minutes"
                  name="durationMins"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={59}
                  step={5}
                  className="w-20"
                  defaultValue={listing?.durationMinutes != null ? listing.durationMinutes % 60 : ""}
                  onChange={(e) => setMinutes(minutesFrom(new FormData(e.currentTarget.form ?? undefined)))}
                  {...invalid("l-duration", shown.durationMinutes)}
                />
                <span className="text-sm text-muted-foreground">min</span>
              </div>
              {shown.durationMinutes ? (
                <FieldError id="l-duration-error" message={shown.durationMinutes} />
              ) : (
                <p className="text-xs text-muted-foreground">
                  {minutes ? `${formatDuration(minutes)} · ` : ""}
                  {limits.min} min to {limits.max / 60} h
                </p>
              )}
            </fieldset>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="l-description">Details for travellers</Label>
            <Textarea
              id="l-description"
              name="description"
              rows={3}
              maxLength={500}
              defaultValue={listing?.description ?? ""}
              placeholder={transport ? "Reclining seats, one tea stop. Boards at Sayedabad" : "What's included, what to bring"}
              {...invalid("l-description", shown.description)}
            />
            <FieldError id="l-description-error" message={shown.description} />
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => close()}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : editing ? "Save" : "Add listing"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
