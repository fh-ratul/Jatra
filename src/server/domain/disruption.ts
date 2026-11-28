import { dateOfTripDay, formatDateOnly } from "./dates";
import { normalize } from "./normalize";

export type MatchableItem = { day: number; location: string; status: "PLANNED" | "AFFECTED" | "CANCELLED" };
export type DisruptionWindow = { location: string; startDate: Date; endDate: Date };

/** Is a calendar date inside [start, end], inclusive? Compared as YYYY-MM-DD strings. */
export function dateInRange(date: Date, start: Date, end: Date): boolean {
  const d = formatDateOnly(date);
  return d >= formatDateOnly(start) && d <= formatDateOnly(end);
}

/**
 * An itinerary item is hit by a disruption when its location contains the disruption's place
 * (case- and whitespace-insensitive, so "Jaflong" matches "Zero Point, Jaflong, Sylhet"),
 * its date falls inside the disruption window, and it has not been cancelled.
 */
export function matchesDisruption(item: MatchableItem, tripStart: Date, disruption: DisruptionWindow): boolean {
  if (item.status === "CANCELLED") return false;
  const place = normalize(disruption.location);
  if (!place || !normalize(item.location).includes(place)) return false;
  return dateInRange(dateOfTripDay(tripStart, item.day), disruption.startDate, disruption.endDate);
}

/** Trip days (1-based) whose date falls inside the disruption window. */
export function blockedTripDays(tripStart: Date, dayCount: number, disruption: Pick<DisruptionWindow, "startDate" | "endDate">) {
  const blocked = new Set<number>();
  for (let day = 1; day <= dayCount; day++) {
    if (dateInRange(dateOfTripDay(tripStart, day), disruption.startDate, disruption.endDate)) blocked.add(day);
  }
  return blocked;
}
