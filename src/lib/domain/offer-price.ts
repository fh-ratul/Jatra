import { priceHint, type PriceHint } from "@/lib/domain/listing-price-hint";
import type { OfferView, PriceStatView } from "@/lib/view-types";

/** Same as the API's `normalize()`: trimmed, lowercase, single spaces. */
function normalize(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Whole-word match, so "Sylhet" doesn't match "Sylheti". */
function mentions(text: string, place: string): boolean {
  return ` ${normalize(text).replace(/[^\p{L}\p{N}]+/gu, " ")} `.includes(` ${normalize(place)} `);
}

/**
 * The fair-price report an offer can honestly be compared with, if any: for transport, one whose
 * item names both ends of the route (a coach seat isn't a CNG ride across town); for stays, a
 * lodging report at that place. Activities vary too much to compare. Most reported wins.
 */
export function comparablePrice(offer: OfferView, prices: PriceStatView[]): PriceStatView | null {
  const matches = prices.filter((s) => {
    if (offer.type === "TRANSPORT") {
      return s.category === "TRANSPORT" && offer.fromPlace !== null && mentions(s.itemName, offer.fromPlace) && mentions(s.itemName, offer.place);
    }
    if (offer.type === "STAY") return s.category === "LODGING" && mentions(s.location, offer.place);
    return false;
  });
  return matches.sort((a, b) => b.count - a.count)[0] ?? null;
}

/** Where the offer's price sits against its comparable report, with that report. */
export function offerPriceHint(offer: OfferView, prices: PriceStatView[]): { hint: PriceHint; stat: PriceStatView } | null {
  const stat = comparablePrice(offer, prices);
  if (!stat) return null;
  const hint = priceHint(offer.price, stat);
  return hint ? { hint, stat } : null;
}
