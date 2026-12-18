"use client";

import { Plus } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFieldMessages, type FieldCopy } from "@/components/shared/use-field-messages";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAction } from "@/lib/use-action";

const copy: FieldCopy = {
  name: { valueMissing: "Give the trip a name, like Sylhet Getaway" },
  destination: { valueMissing: "Where are you headed?" },
  startDate: { valueMissing: "When does it start?" },
  endDate: { valueMissing: "When does it end?", rangeUnderflow: "It can't end before it starts" },
};

/**
 * "New trip" button and form. Pass `initial` to start from a suggested place, and `trigger` to open
 * it from something other than the default button (a place card on the dashboard).
 */
export function CreateTripDialog({
  initial,
  trigger,
}: {
  initial?: { name: string; destination: string };
  trigger?: { render: React.ReactElement; children: React.ReactNode };
} = {}) {
  const router = useRouter();
  const { run, pending } = useAction();
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState("");
  const { formProps, guard, reset, describe, message } = useFieldMessages(copy);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!guard()) return;
    const form = Object.fromEntries(new FormData(event.currentTarget));
    const trip = await run(() => api<{ id: string }>("/api/trips", { body: form }), {
      success: `Created “${String(form.name)}”. Add your first stops and invite the group`,
      refresh: false,
    });
    if (!trip) return;
    setOpen(false);
    router.push(`/trips/${trip.id}`);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      {trigger ? (
        <DialogTrigger render={trigger.render}>{trigger.children}</DialogTrigger>
      ) : (
        <DialogTrigger render={<Button className="h-9 px-3.5" />}>
          <Plus /> New trip
        </DialogTrigger>
      )}
      <DialogContent>
        <form {...formProps} onSubmit={onSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{initial ? `Plan a trip to ${initial.destination}` : "Plan a new trip"}</DialogTitle>
            <DialogDescription>You&apos;ll be the owner. Invite your group once it&apos;s created</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="trip-name">Trip name</Label>
            <Input id="trip-name" name="name" required maxLength={80} placeholder="Sylhet Getaway" defaultValue={initial?.name} {...describe("name")} />
            {message("name")}
          </div>
          <div className="space-y-2">
            <Label htmlFor="trip-destination">Destination</Label>
            <Input id="trip-destination" name="destination" required maxLength={80} placeholder="Sylhet" defaultValue={initial?.destination} {...describe("destination")} />
            {message("destination")}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="trip-start">Starts</Label>
              <Input
                id="trip-start"
                name="startDate"
                type="date"
                required
                value={start}
                onChange={(e) => setStart(e.target.value)}
                {...describe("startDate")}
              />
              {message("startDate")}
            </div>
            <div className="space-y-2">
              <Label htmlFor="trip-end">Ends</Label>
              <Input id="trip-end" name="endDate" type="date" required min={start || undefined} {...describe("endDate")} />
              {message("endDate")}
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>{pending ? "Creating…" : "Create trip"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
