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
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAction } from "@/lib/use-action";

export function CreateTripDialog() {
  const router = useRouter();
  const { run, pending } = useAction();
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button className="h-9 px-3.5" />}>
        <Plus /> New trip
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Plan a new trip</DialogTitle>
            <DialogDescription>You&apos;ll be the owner. Invite your group once it&apos;s created</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="trip-name">Trip name</Label>
            <Input id="trip-name" name="name" required maxLength={80} placeholder="Sylhet Getaway" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="trip-destination">Destination</Label>
            <Input id="trip-destination" name="destination" required maxLength={80} placeholder="Sylhet" />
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
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="trip-end">Ends</Label>
              <Input id="trip-end" name="endDate" type="date" required min={start || undefined} />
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
