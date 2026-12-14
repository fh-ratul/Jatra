// Plain module (not "use client") so server pages can read the tab list too.
export const TRIP_TABS = ["itinerary", "book", "proposals", "expenses", "members"] as const;
export type TripTab = (typeof TRIP_TABS)[number];

export function parseTripTab(value: unknown): TripTab {
  return TRIP_TABS.find((t) => t === value) ?? "itinerary";
}
