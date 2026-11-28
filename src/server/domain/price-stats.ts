export const OVERPRICED_FACTOR = 1.2;
export const LOW_CONFIDENCE_COUNT = 3;
export const DAILY_REPORT_LIMIT = 20;

/** Percentile with linear interpolation between closest ranks. `sorted` must be ascending. */
export function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) throw new Error("percentile of empty list");
  const pos = (sorted.length - 1) * p;
  const lower = Math.floor(pos);
  const upper = Math.ceil(pos);
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (pos - lower);
}

export type PriceSummary = { count: number; min: number; max: number; p25: number; median: number; p75: number };

/** Whole-taka summary of reported amounts (null when there are none). */
export function summarizePrices(amounts: number[]): PriceSummary | null {
  if (amounts.length === 0) return null;
  const sorted = [...amounts].sort((a, b) => a - b);
  return {
    count: sorted.length,
    min: sorted[0],
    max: sorted[sorted.length - 1],
    p25: Math.round(percentile(sorted, 0.25)),
    median: Math.round(percentile(sorted, 0.5)),
    p75: Math.round(percentile(sorted, 0.75)),
  };
}

export type QuoteVerdict = "OVERPRICED" | "FAIR" | "GOOD_DEAL" | "NO_DATA";

/** A quote above p75 × 1.2 is overpriced; below p25 is a good deal. */
export function judgeQuote(amount: number, summary: PriceSummary | null): { verdict: QuoteVerdict; limit: number | null } {
  if (!summary) return { verdict: "NO_DATA", limit: null };
  const limit = summary.p75 * OVERPRICED_FACTOR;
  if (amount > limit) return { verdict: "OVERPRICED", limit: Math.round(limit) };
  if (amount < summary.p25) return { verdict: "GOOD_DEAL", limit: Math.round(limit) };
  return { verdict: "FAIR", limit: Math.round(limit) };
}
