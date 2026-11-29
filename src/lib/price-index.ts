import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { apiUrl } from "@/lib/server-api";
import type { PriceStatView } from "@/lib/view-types";

/** Must match the API's tag names (it calls /api/revalidate with them after a new report). */
export const PRICES_TAG = "prices";

/**
 * The whole fair-price index, from the API's public endpoint. Cached across requests and users;
 * the API expires the tag when someone reports a price, so the next view is fresh.
 */
export async function getPriceIndex(): Promise<PriceStatView[]> {
  "use cache";
  cacheTag(PRICES_TAG);
  cacheLife("hours");

  const res = await fetch(apiUrl("/api/prices"));
  if (!res.ok) throw new Error(`Price index request failed (${res.status})`);
  const json = (await res.json()) as { data: PriceStatView[] };
  return json.data;
}
