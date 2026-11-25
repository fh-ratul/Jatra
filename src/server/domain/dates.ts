// Calendar-date helpers. Trip and disruption dates are stored as @db.Date, which Prisma
// returns as UTC midnight, so all arithmetic here stays in UTC to avoid timezone drift.

const DAY_MS = 24 * 60 * 60 * 1000;

/** UTC midnight of the given instant's UTC calendar day. */
export function toDateOnly(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

/** Parse "YYYY-MM-DD" as a UTC calendar date. */
export function parseDateOnly(value: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw new Error(`Invalid date: ${value}`);
  const [, y, m, d] = match;
  const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
  if (formatDateOnly(date) !== value) throw new Error(`Invalid date: ${value}`);
  return date;
}

/** "YYYY-MM-DD" for a date (UTC). */
export function formatDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(date: Date, days: number): Date {
  return new Date(toDateOnly(date).getTime() + days * DAY_MS);
}

/** Whole days from `from` to `to` (both treated as calendar dates). */
export function daysBetween(from: Date, to: Date): number {
  return Math.round((toDateOnly(to).getTime() - toDateOnly(from).getTime()) / DAY_MS);
}

/** Number of days in a trip, inclusive of both ends. */
export function tripLength(startDate: Date, endDate: Date): number {
  return daysBetween(startDate, endDate) + 1;
}

/** Calendar date of a 1-based trip day. */
export function dateOfTripDay(tripStart: Date, day: number): Date {
  return addDays(tripStart, day - 1);
}
