"use client";

import { CalendarPlus, Plus, X } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldMessage, nudge } from "@/components/shared/field-message";
import { useFieldMessages, type FieldCopy } from "@/components/shared/use-field-messages";
import { api } from "@/lib/api";
import { addDaysToDate, dhakaDate, formatBDT, listingCopy, plural, weekdayOf } from "@/lib/format";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import type { ListingView, SlotScheduleResult } from "@/lib/view-types";

/** Same limits as the API (`slotsFromSchedule`); the API has the final say. */
const MAX_DAYS = 90;
const MAX_TIMES = 12;

const WEEKDAYS = [
  { day: 6, short: "Sat", long: "Saturday" },
  { day: 0, short: "Sun", long: "Sunday" },
  { day: 1, short: "Mon", long: "Monday" },
  { day: 2, short: "Tue", long: "Tuesday" },
  { day: 3, short: "Wed", long: "Wednesday" },
  { day: 4, short: "Thu", long: "Thursday" },
  { day: 5, short: "Fri", long: "Friday" },
];

const defaultTime = { TRANSPORT: "07:30", STAY: "14:00", ACTIVITY: "10:00" } as const;

/** How many slots the schedule could create (before skipping past or existing ones). */
function countSlots(from: string, to: string, weekdays: Set<number>, times: number): number {
  if (!from || !to || to < from) return 0;
  let count = 0;
  for (let d = from, i = 0; d <= to && i < MAX_DAYS + 1; d = addDaysToDate(d, 1), i++) {
    if (weekdays.has(weekdayOf(d))) count += times;
  }
  return count;
}

function resultMessage(r: SlotScheduleResult, noun: readonly [string, string]): string {
  const skipped = [
    r.skippedExisting ? `${plural(r.skippedExisting, noun)} already existed` : "",
    r.skippedPast ? `${plural(r.skippedPast, noun)} were already past` : "",
  ].filter(Boolean);
  const head = r.created ? `Added ${plural(r.created, noun)}` : "Nothing new to add";
  return skipped.length ? `${head}. ${skipped.join(", ")}` : head;
}

/** Create a listing's slots from a weekly pattern, in Dhaka time. Stays get one check-in time. */
function scheduleCopy(stay: boolean): FieldCopy {
  const times = Object.fromEntries(
    Array.from({ length: MAX_TIMES }, (_, i) => [`s-time-${i}`, { valueMissing: stay ? "Pick a check-in time" : "Pick a time, or remove this one" }]),
  );
  return {
    "s-from": { valueMissing: "Pick the first day", rangeUnderflow: "Today or later" },
    "s-to": {
      valueMissing: "Pick the last day",
      rangeUnderflow: "It can't end before it starts",
      rangeOverflow: `At most ${MAX_DAYS} days at a time`,
    },
    ...times,
  };
}

export function ScheduleForm({ listing }: { listing: ListingView }) {
  const { run, pending } = useAction();
  const copy = listingCopy[listing.type];
  const stay = listing.type === "STAY";
  const tomorrow = addDaysToDate(dhakaDate(), 1);
  const [from, setFrom] = useState(tomorrow);
  const [to, setTo] = useState(addDaysToDate(tomorrow, 27));
  const [weekdays, setWeekdays] = useState(() => new Set(WEEKDAYS.map((w) => w.day)));
  const [times, setTimes] = useState<string[]>([defaultTime[listing.type]]);
  const [daysProblem, setDaysProblem] = useState<string | null>(null);
  const daysRef = useRef<HTMLFieldSetElement>(null);
  const checks = useFieldMessages(scheduleCopy(stay));

  const validTimes = [...new Set(times.filter(Boolean))];
  const total = countSlots(from, to, weekdays, validTimes.length);
  const tooLong = from && to && to > addDaysToDate(from, MAX_DAYS - 1);

  function toggle(day: number) {
    setWeekdays((current) => {
      const next = new Set(current);
      if (next.has(day)) next.delete(day);
      else next.add(day);
      return next;
    });
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!checks.guard()) return;
    const problem =
      weekdays.size === 0 ? "Pick at least one day" : total === 0 ? "None of those days fall between the dates" : null;
    setDaysProblem(problem);
    if (problem) {
      nudge(daysRef.current);
      return;
    }
    await run(
      () =>
        api<SlotScheduleResult>(`/api/operator/listings/${listing.id}/slots`, {
          body: { from, to, weekdays: [...weekdays], times: validTimes },
        }),
      { success: (r) => resultMessage(r, copy.slotNoun) },
    );
  }

  return (
    <form {...checks.formProps} onSubmit={onSubmit} className="space-y-5 rounded-2xl border bg-card p-5">
      <div className="space-y-1">
        <h2 className="text-lg font-bold tracking-[-0.025em]">Add {copy.slotNoun[1]}</h2>
        <p className="text-sm text-muted-foreground">
          Pick the days and {stay ? "check-in time" : "times"}, in Bangladesh time. Each starts at{" "}
          {formatBDT(listing.price)} per {copy.unit} with {plural(listing.capacity, copy.capacityNoun)}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="s-from">From</Label>
          <Input
            id="s-from"
            type="date"
            required
            min={dhakaDate()}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            {...checks.describe("s-from")}
          />
          {checks.message("s-from")}
        </div>
        <div className="space-y-2">
          <Label htmlFor="s-to">To</Label>
          <Input
            id="s-to"
            type="date"
            required
            min={from || undefined}
            max={from ? addDaysToDate(from, MAX_DAYS - 1) : undefined}
            value={to}
            onChange={(e) => setTo(e.target.value)}
            {...checks.describe("s-to")}
            aria-invalid={tooLong || checks.errors["s-to"] ? true : undefined}
          />
          {checks.message("s-to", tooLong ? `At most ${MAX_DAYS} days at a time` : null)}
        </div>
      </div>

      <fieldset ref={daysRef} className="space-y-2" aria-describedby="s-days-message">
        <legend className="text-sm leading-none font-medium">On these days</legend>
        <div className="flex flex-wrap gap-1.5">
          {WEEKDAYS.map((w) => {
            const on = weekdays.has(w.day);
            return (
              <button
                key={w.day}
                type="button"
                aria-pressed={on}
                aria-label={w.long}
                onClick={() => {
                  toggle(w.day);
                  setDaysProblem(null);
                }}
                className={cn(
                  "h-9 min-w-11 rounded-lg border px-2 text-sm transition-colors duration-150",
                  on ? "border-transparent bg-ink text-ink-foreground" : "bg-background text-muted-foreground hover:text-foreground",
                )}
              >
                {w.short}
              </button>
            );
          })}
        </div>
        {daysProblem ? (
          <FieldMessage id="s-days-message" tone="error">
            {daysProblem}
          </FieldMessage>
        ) : (
          <span id="s-days-message" hidden />
        )}
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm leading-none font-medium">{stay ? "Check-in time" : "Times"}</legend>
        <div className="space-y-2">
          {times.map((time, i) => (
            <div key={i} className="flex items-center gap-2">
              <Input
                id={`s-time-${i}`}
                type="time"
                required
                aria-label={stay ? "Check-in time" : `Time ${i + 1}`}
                value={time}
                onChange={(e) => setTimes((t) => t.map((v, j) => (j === i ? e.target.value : v)))}
                className="w-36"
                {...checks.describe(`s-time-${i}`)}
              />
              {times.length > 1 ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove time ${i + 1}`}
                  onClick={() => setTimes((t) => t.filter((_, j) => j !== i))}
                >
                  <X />
                </Button>
              ) : null}
            </div>
          ))}
        </div>
        {times.map((_, i) => (checks.errors[`s-time-${i}`] ? <div key={i}>{checks.message(`s-time-${i}`)}</div> : null))}
        {!stay && times.length < MAX_TIMES ? (
          <Button type="button" variant="ghost" size="sm" onClick={() => setTimes((t) => [...t, ""])}>
            <Plus /> Add a time
          </Button>
        ) : null}
      </fieldset>

      <Button type="submit" className="h-10 w-full" disabled={pending}>
        <CalendarPlus />
        {pending ? "Adding…" : total ? `Add up to ${plural(total, copy.slotNoun)}` : `Pick days and ${stay ? "a time" : "times"}`}
      </Button>
    </form>
  );
}
