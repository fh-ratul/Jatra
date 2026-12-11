import type { ProviderType } from "@/lib/view-types";

// Copy of the API's listing limits (backend src/modules/inventory/domain.ts), used for form
// hints and input bounds. The API stays the source of truth.

export const PRICE_MAX = 100_000;

export const CAPACITY_MAX: Record<ProviderType, number> = { TRANSPORT: 60, STAY: 50, ACTIVITY: 100 };

/** Minutes; stays have no duration. */
export const DURATION_LIMITS: Record<Exclude<ProviderType, "STAY">, { min: number; max: number }> = {
  TRANSPORT: { min: 15, max: 24 * 60 },
  ACTIVITY: { min: 15, max: 12 * 60 },
};
