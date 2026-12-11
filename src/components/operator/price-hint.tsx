import { ToneBadge } from "@/components/shared/badges";
import { priceHint, relatedPrices } from "@/lib/domain/listing-price-hint";
import { formatBDT } from "@/lib/format";
import type { PriceStatView } from "@/lib/view-types";

const verdictBadge = {
  GOOD_DEAL: { t: "green", label: "Below typical" },
  FAIR: { t: "neutral", label: "Typical" },
  OVERPRICED: { t: "red", label: "Well above typical" },
} as const;

/**
 * What travellers reported paying near this listing's places (the fair-price index), and where
 * the price being typed sits against each. Advice only: the operator sets their own price.
 */
export function PriceHint({
  prices,
  places,
  price,
}: {
  prices: PriceStatView[];
  places: string[];
  price: number;
}) {
  const related = relatedPrices(prices, places);
  const named = places.map((p) => p.trim()).filter(Boolean);
  if (named.length === 0) return null;

  if (related.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        No fair prices reported around {named.join(" or ")} yet
      </p>
    );
  }

  return (
    <section aria-label="Fair prices travellers reported" className="space-y-2 rounded-xl bg-raised px-4 py-3">
      <p className="text-xs font-medium text-muted-foreground">What travellers paid nearby</p>
      <ul className="space-y-2">
        {related.map((stat) => {
          const hint = priceHint(price, stat);
          const badge = hint ? verdictBadge[hint.verdict] : null;
          return (
            <li key={stat.itemKey} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm">
              <span className="min-w-0">
                {stat.itemName}
                <span className="text-muted-foreground"> · {stat.location}</span>
              </span>
              <span className="flex items-center gap-2 tabular-nums">
                <span className="text-muted-foreground">
                  {formatBDT(stat.p25)}–{formatBDT(stat.p75)} · {stat.count} {stat.count === 1 ? "report" : "reports"}
                </span>
                {badge ? (
                  <ToneBadge t={badge.t}>
                    {badge.label}
                    {hint?.lowConfidence ? "?" : ""}
                  </ToneBadge>
                ) : null}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted-foreground">
        The typical range is the middle half of reports. Check they&apos;re for the same thing as yours (per seat, per
        vehicle, per room)
      </p>
    </section>
  );
}
