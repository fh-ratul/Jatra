import type { TripRole } from "./view-types";

const rank: Record<TripRole, number> = { VIEWER: 1, EDITOR: 2, OWNER: 3 };

/** UI-side role check for hiding actions. The API enforces the same rule with requireTripRole. */
export function atLeast(role: TripRole, min: TripRole): boolean {
  return rank[role] >= rank[min];
}
