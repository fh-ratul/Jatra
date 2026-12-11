import { judgeQuote, LOW_CONFIDENCE_COUNT, type QuoteVerdict } from "@/lib/domain/price-stats";
import type { PriceCategory, PriceStatView, ProviderType } from "@/lib/view-types";

/** Which fair-price category an operator's listings compare against. */
export const priceCategoryFor: Record<ProviderType, PriceCategory> = {
  TRANSPORT: "TRANSPORT",
  STAY: "LODGING",
  ACTIVITY: "ACTIVITY",
};

/** Same as the API's `normalize()`: trimmed, lowercase, single spaces. */
function normalize(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, " ");
}

/** "Sylhet" matches "Sylhet" and "Sylhet City", word for word (not "Sylheti"). */
function samePlace(a: string, b: string): boolean {
  const x = ` ${normalize(a)} `;
  const y = ` ${normalize(b)} `;
  return x.trim().length >= 2 && y.trim().length >= 2 && (x.includes(y) || y.includes(x));
}

/**
 * Reported prices travellers paid near the listing's places, most reported first.
 * `stats` should already be in the listing's category.
 */
export function relatedPrices(stats: PriceStatView[], places: (string | null | undefined)[], limit = 3): PriceStatView[] {
  const wanted = places.filter((p): p is string => Boolean(p?.trim()));
  if (wanted.length === 0) return [];
  return stats
    .filter((s) => wanted.some((p) => samePlace(s.location, p) || samePlace(s.itemName, p)))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

export type PriceHint = { verdict: Exclude<QuoteVerdict, "NO_DATA">; lowConfidence: boolean } | null;

/** Where a price sits against one item's reports: below p25, typical, or above p75 × 1.2. */
export function priceHint(price: number, stat: PriceStatView): PriceHint {
  if (!Number.isFinite(price) || price <= 0) return null;
  const { verdict } = judgeQuote(price, stat);
  if (verdict === "NO_DATA") return null;
  return { verdict, lowConfidence: stat.count < LOW_CONFIDENCE_COUNT };
}
