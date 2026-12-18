import { tripDayCount } from "@/lib/format";

export type TripPhase =
  | { kind: "upcoming"; daysToGo: number }
  | { kind: "now"; day: number; of: number }
  | { kind: "past" };

/** Where a trip stands on a Dhaka calendar date ("YYYY-MM-DD"). */
export function tripPhase(trip: { startDate: string; endDate: string }, today: string): TripPhase {
  const start = trip.startDate.slice(0, 10);
  const end = trip.endDate.slice(0, 10);
  if (end < today) return { kind: "past" };
  if (start > today) return { kind: "upcoming", daysToGo: tripDayCount(today, start) - 1 };
  return { kind: "now", day: tripDayCount(start, today), of: tripDayCount(start, end) };
}

/** "Starts tomorrow", "Starts in 7 days", "Day 2 of 3", "Ended". */
export function phaseLabel(phase: TripPhase): string {
  if (phase.kind === "past") return "Ended";
  if (phase.kind === "now") return `Day ${phase.day} of ${phase.of}`;
  if (phase.daysToGo === 1) return "Starts tomorrow";
  return `Starts in ${phase.daysToGo} days`;
}

/** Morning before noon, afternoon until five, evening after (Bangladesh time). */
export function greeting(dhakaHour: number): string {
  if (dhakaHour < 5 || dhakaHour >= 17) return "Good evening";
  if (dhakaHour < 12) return "Good morning";
  return "Good afternoon";
}

const dhakaHourFormat = new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Dhaka" });

export function dhakaHour(now: Date = new Date()): number {
  return Number(dhakaHourFormat.format(now));
}

/** The first word of a name, for a friendly greeting. */
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

