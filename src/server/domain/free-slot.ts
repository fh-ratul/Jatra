/** Stops take one-hour slots from 08:00 to 20:00. */
export const SLOT_TIMES = Array.from({ length: 13 }, (_, i) => `${String(8 + i).padStart(2, "0")}:00`);

export type Slot = { day: number; time: string };

export const slotKey = (day: number, time: string) => `${day}|${time}`;

/**
 * The first free slot strictly after (fromDay, fromTime), within the trip, skipping blocked days
 * and slots already taken. Returns null when nothing is free before the trip ends.
 */
export function findNextFreeSlot(input: {
  fromDay: number;
  fromTime: string;
  dayCount: number;
  occupied: ReadonlySet<string>;
  blockedDays: ReadonlySet<number>;
}): Slot | null {
  for (let day = Math.max(1, input.fromDay); day <= input.dayCount; day++) {
    if (input.blockedDays.has(day)) continue;
    for (const time of SLOT_TIMES) {
      if (day === input.fromDay && time <= input.fromTime) continue;
      if (!input.occupied.has(slotKey(day, time))) return { day, time };
    }
  }
  return null;
}
