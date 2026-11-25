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
import { SimpleSelect } from "@/components/shared/simple-select";
import { formatLongDate, tripDayDate } from "@/lib/format";
import type { ItineraryItemView } from "@/lib/view-types";

export type ItemFormValues = Pick<ItineraryItemView, "day" | "startTime" | "title" | "location" | "notes">;

export function ItemFormDialog({
  open,
  onOpenChange,
  tripStart,
  dayCount,
  initial,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tripStart: string;
  dayCount: number;
  initial: Partial<ItemFormValues> & { id?: string };
  onSave: (values: ItemFormValues) => void;
}) {
  const isEdit = Boolean(initial.id);
  const [day, setDay] = useState(String(initial.day ?? 1));
  const dayOptions = Array.from({ length: dayCount }, (_, i) => ({
    value: String(i + 1),
    label: `Day ${i + 1} · ${formatLongDate(tripDayDate(tripStart, i + 1))}`,
  }));

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const notes = String(form.get("notes") ?? "").trim();
    onSave({
      day: Number(day),
      startTime: String(form.get("startTime")),
      title: String(form.get("title")).trim(),
      location: String(form.get("location")).trim(),
      notes: notes || null,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {/* key resets the uncontrolled fields whenever a different item is opened */}
        <form key={initial.id ?? `new-${initial.day}`} onSubmit={onSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{isEdit ? "Edit stop" : "Add a stop"}</DialogTitle>
            <DialogDescription>Stops take one-hour slots between 8 am and 8 pm.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-[1fr_8rem] gap-3">
            <div className="space-y-2">
              <Label htmlFor="item-day">Day</Label>
              <SimpleSelect id="item-day" value={day} onChange={setDay} options={dayOptions} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="item-time">Time</Label>
              <Input
                id="item-time"
                name="startTime"
                type="time"
                required
                min="08:00"
                max="20:00"
                step={3600}
                defaultValue={initial.startTime ?? "09:00"}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="item-title">What</Label>
            <Input
              id="item-title"
              name="title"
              required
              maxLength={120}
              defaultValue={initial.title}
              placeholder="Ratargul Swamp Forest boat"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="item-location">Where</Label>
            <Input
              id="item-location"
              name="location"
              required
              maxLength={120}
              defaultValue={initial.location}
              placeholder="Gowainghat, Sylhet"
            />
            <p className="text-xs text-muted-foreground">Include the area name so disruptions can match it.</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="item-notes">Notes (optional)</Label>
            <Textarea id="item-notes" name="notes" maxLength={500} rows={2} defaultValue={initial.notes ?? ""} />
          </div>
          <DialogFooter>
            <Button type="submit">{isEdit ? "Save changes" : "Add stop"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
