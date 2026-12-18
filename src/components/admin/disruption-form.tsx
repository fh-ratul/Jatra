"use client";

import { Send } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SimpleSelect } from "@/components/shared/simple-select";
import { useFieldMessages, type FieldCopy } from "@/components/shared/use-field-messages";
import { api } from "@/lib/api";
import { disruptionLabel } from "@/lib/format";
import { useAction } from "@/lib/use-action";
import type { DisruptionType, Severity } from "@/lib/view-types";

const typeOptions = (Object.keys(disruptionLabel) as DisruptionType[]).map((t) => ({ value: t, label: disruptionLabel[t] }));
const severityOptions: { value: Severity; label: string }[] = [
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
];

type Result = { affectedItems: number; affectedTrips: number };

function summary(location: string, r: Result) {
  if (r.affectedItems === 0) return `Posted for ${location}. No planned stops were affected`;
  const stops = `${r.affectedItems} ${r.affectedItems === 1 ? "stop" : "stops"}`;
  const trips = `${r.affectedTrips} ${r.affectedTrips === 1 ? "trip" : "trips"}`;
  return `Posted for ${location}: ${stops} in ${trips} now have a new time up for a vote`;
}

const copy: FieldCopy = {
  location: { valueMissing: "Which place? Stops whose location contains it are affected" },
  startDate: { valueMissing: "When does it start?" },
  endDate: { valueMissing: "When does it end?", rangeUnderflow: "It can't end before it starts" },
};

export function DisruptionForm() {
  const { run, pending } = useAction();
  const [type, setType] = useState<DisruptionType>("WEATHER");
  const [severity, setSeverity] = useState<Severity>("MEDIUM");
  const [start, setStart] = useState("");
  const { formProps, guard, reset, describe, message } = useFieldMessages(copy);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!guard()) return;
    const formEl = event.currentTarget;
    const form = Object.fromEntries(new FormData(formEl));
    const location = String(form.location);
    const result = await run(() => api<Result>("/api/disruptions", { body: { ...form, type, severity } }), {
      success: (r) => summary(location, r),
    });
    if (!result) return;
    formEl.reset();
    setStart("");
    reset();
  }

  return (
    <form {...formProps} onSubmit={onSubmit} className="space-y-4 rounded-2xl border bg-card p-5">
      <div className="space-y-1">
        <h2 className="text-lg font-bold tracking-[-0.025em]">Post a disruption</h2>
        <p className="text-sm text-muted-foreground">
          Stops whose location contains this place, on these dates, are marked affected and moved by vote
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="d-location">Place</Label>
        <Input id="d-location" name="location" required maxLength={80} placeholder="Jaflong" {...describe("location")} />
        {message("location")}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="d-start">From</Label>
          <Input
            id="d-start"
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
          <Label htmlFor="d-end">To</Label>
          <Input id="d-end" name="endDate" type="date" required min={start || undefined} {...describe("endDate")} />
          {message("endDate")}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="d-type">Type</Label>
          <SimpleSelect id="d-type" value={type} onChange={setType} options={typeOptions} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="d-severity">Severity</Label>
          <SimpleSelect id="d-severity" value={severity} onChange={setSeverity} options={severityOptions} />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="d-note">Note for travellers</Label>
        <Textarea id="d-note" name="note" rows={3} maxLength={300} placeholder="Heavy rain warning; river boats suspended" />
      </div>
      <Button type="submit" className="h-10 w-full" disabled={pending}>
        <Send /> {pending ? "Re-planning trips…" : "Post and re-plan"}
      </Button>
    </form>
  );
}
