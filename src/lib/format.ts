const bdt = new Intl.NumberFormat("en-BD", { maximumFractionDigits: 0 });

/** Whole-taka amount as "৳1,250". Negative amounts keep the sign in front: "−৳300". */
export function formatBDT(amount: number): string {
  const sign = amount < 0 ? "−" : "";
  return `${sign}৳${bdt.format(Math.abs(Math.round(amount)))}`;
}

function parseDay(date: string): Date {
  return new Date(`${date.slice(0, 10)}T00:00:00Z`);
}

const shortDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const longDate = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/** "9 Dec" */
export function formatShortDate(date: string): string {
  return shortDate.format(parseDay(date));
}

/** "Wed, 9 Dec" */
export function formatLongDate(date: string): string {
  return longDate.format(parseDay(date));
}

/** "9–11 Dec 2026" or "30 Dec – 2 Jan 2027" */
export function formatDateRange(start: string, end: string): string {
  const s = parseDay(start);
  const e = parseDay(end);
  const year = e.getUTCFullYear();
  if (start === end) return `${shortDate.format(s)} ${year}`;
  if (s.getUTCMonth() === e.getUTCMonth() && s.getUTCFullYear() === e.getUTCFullYear()) {
    return `${s.getUTCDate()}–${shortDate.format(e)} ${year}`;
  }
  return `${shortDate.format(s)} – ${shortDate.format(e)} ${year}`;
}

/** Calendar date of a 1-based trip day, as "YYYY-MM-DD". */
export function tripDayDate(tripStart: string, day: number): string {
  const d = parseDay(tripStart);
  d.setUTCDate(d.getUTCDate() + day - 1);
  return d.toISOString().slice(0, 10);
}

export function tripDayCount(start: string, end: string): number {
  return Math.round((parseDay(end).getTime() - parseDay(start).getTime()) / 86_400_000) + 1;
}

/** "08:00" → "8:00 am" */
export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h < 12 ? "am" : "pm";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** "2 h ago", "3 d ago", or a short date for anything older than a week. */
export function formatRelative(iso: string, now: Date = new Date()): string {
  const diff = (now.getTime() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86_400) return `${Math.floor(diff / 3600)} h ago`;
  if (diff < 7 * 86_400) return `${Math.floor(diff / 86_400)} d ago`;
  return formatShortDate(iso);
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export const roleLabel = { OWNER: "Owner", EDITOR: "Editor", VIEWER: "Viewer" } as const;

export const categoryLabel = {
  TRANSPORT: "Transport",
  FOOD: "Food",
  LODGING: "Lodging",
  ACTIVITY: "Activity",
  OTHER: "Other",
} as const;

export const disruptionLabel = {
  WEATHER: "Weather",
  TRANSPORT: "Transport",
  CLOSURE: "Closure",
  STRIKE: "Strike",
} as const;

export const providerTypeLabel = { TRANSPORT: "Transport", STAY: "Stay", ACTIVITY: "Activity" } as const;

export const providerTypeHint = {
  TRANSPORT: "Buses, CNGs, cars and boats between places",
  STAY: "Hotels, cottages and resorts",
  ACTIVITY: "Boat rides, guides and tours at a place",
} as const;

/** "+8801711000101" → "01711-000101", the way people write it here. Other input is returned as is. */
export function formatBdPhone(e164: string): string {
  const match = /^\+880(1\d{3})(\d{6})$/.exec(e164);
  return match ? `0${match[1]}-${match[2]}` : e164;
}

/** Words that depend on what an operator sells. */
export const listingCopy = {
  TRANSPORT: {
    unit: "seat",
    capacityLabel: "Seats per departure",
    capacityNoun: ["seat", "seats"],
    slotNoun: ["departure", "departures"],
    titlePlaceholder: "AC coach, Dhaka to Sylhet",
    placeLabel: "To",
  },
  STAY: {
    unit: "night",
    capacityLabel: "Rooms",
    capacityNoun: ["room", "rooms"],
    slotNoun: ["night", "nights"],
    titlePlaceholder: "Bamboo cottage for two",
    placeLabel: "Where",
  },
  ACTIVITY: {
    unit: "person",
    capacityLabel: "Spots per session",
    capacityNoun: ["spot", "spots"],
    slotNoun: ["session", "sessions"],
    titlePlaceholder: "Boat to Zero Point",
    placeLabel: "Where",
  },
} as const;

/** "1 seat", "36 seats" */
export function plural(n: number, [one, many]: readonly [string, string]): string {
  return `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;
}

/** 360 → "6 h", 90 → "1 h 30 min", 45 → "45 min" */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

const dhakaDay = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Dhaka" });
const dhakaClock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Dhaka" });

/** An instant in Bangladesh time: "Sat 12 Dec · 7:30 am". */
export function formatDhakaDateTime(iso: string): string {
  const date = new Date(iso);
  return `${dhakaDay.format(date).replace(",", "")} · ${formatTime(dhakaClock.format(date))}`;
}

const dhakaDateKey = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Asia/Dhaka" });

/** The Dhaka calendar date of an instant, "YYYY-MM-DD" (default: now). */
export function dhakaDate(instant: Date | string = new Date()): string {
  return dhakaDateKey.format(new Date(instant));
}

/** "YYYY-MM-DD" plus whole days. */
export function addDaysToDate(date: string, days: number): string {
  const d = parseDay(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** An instant's Dhaka clock time: "7:30 am". */
export function formatDhakaTime(iso: string): string {
  return formatTime(dhakaClock.format(new Date(iso)));
}

/** Weekday (0 = Sunday) of a "YYYY-MM-DD" calendar date. */
export function weekdayOf(date: string): number {
  return parseDay(date).getUTCDay();
}
