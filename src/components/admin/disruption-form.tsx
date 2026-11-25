"use client";

import { Send } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SimpleSelect } from "@/components/shared/simple-select";
import { disruptionLabel } from "@/lib/format";
import { previewSave } from "@/lib/preview";
import type { DisruptionType, Severity } from "@/lib/view-types";

const typeOptions = (Object.keys(disruptionLabel) as DisruptionType[]).map((t) => ({ value: t, label: disruptionLabel[t] }));
const severityOptions: { value: Severity; label: string }[] = [
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
];

export function DisruptionForm() {
  const [type, setType] = useState<DisruptionType>("WEATHER");
  const [severity, setSeverity] = useState<Severity>("MEDIUM");
  const [start, setStart] = useState("");

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    // Phase 4: POST /api/disruptions → { affectedItems, affectedTrips }
    previewSave(`Disruption posted for ${String(form.get("location"))}. Matching stops get flagged and proposals are sent.`);
    event.currentTarget.reset();
    setStart("");
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-xl border bg-card p-4">
      <div className="space-y-1">
        <h2 className="font-semibold">Post a disruption</h2>
        <p className="text-sm text-muted-foreground">
          Stops whose location contains this place, on these dates, are marked affected and moved by vote.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="d-location">Place</Label>
        <Input id="d-location" name="location" required maxLength={80} placeholder="Jaflong" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="d-start">From</Label>
          <Input id="d-start" name="startDate" type="date" required value={start} onChange={(e) => setStart(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="d-end">To</Label>
          <Input id="d-end" name="endDate" type="date" required min={start || undefined} />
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
      <Button type="submit" className="w-full">
        <Send /> Post and re-plan
      </Button>
    </form>
  );
}
