import "server-only";
import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { db } from "@/server/db";
import { priceItemKey } from "@/server/domain/normalize";
import { DAILY_REPORT_LIMIT, judgeQuote, summarizePrices } from "@/server/domain/price-stats";
import { HttpError } from "@/server/http";
import type { ReportPriceInput } from "@/server/validation/prices";
import type { PriceCategory, PriceStatView } from "@/lib/view-types";

export const PRICES_TAG = "prices";
const itemTag = (itemKey: string) => `prices:${itemKey}`;

/**
 * The whole index, grouped by item and place. Cached with tags and refreshed whenever a
 * report comes in (see reportPrice), so lookups don't hit the database on every request.
 */
export async function getPriceIndex(): Promise<PriceStatView[]> {
  "use cache";
  cacheTag(PRICES_TAG);
  cacheLife("hours");

  const reports = await db.priceReport.findMany({
    orderBy: { createdAt: "desc" },
    select: { itemKey: true, itemName: true, location: true, category: true, amount: true },
  });
  const groups = new Map<string, { latest: (typeof reports)[number]; amounts: number[] }>();
  for (const r of reports) {
    const group = groups.get(r.itemKey);
    if (group) group.amounts.push(r.amount);
    else groups.set(r.itemKey, { latest: r, amounts: [r.amount] });
  }

  const stats: PriceStatView[] = [];
  for (const [itemKey, { latest, amounts }] of groups) {
    const summary = summarizePrices(amounts);
    if (!summary) continue;
    // Shown with the most recent reporter's spelling of the name and place.
    stats.push({ itemKey, itemName: latest.itemName, location: latest.location, category: latest.category, ...summary });
  }
  return stats.sort((a, b) => b.count - a.count || a.itemName.localeCompare(b.itemName));
}

/** One item's stats, cached under its own tag as well as the index tag. */
export async function getPriceStat(itemKey: string): Promise<PriceStatView | null> {
  "use cache";
  cacheTag(PRICES_TAG, itemTag(itemKey));
  cacheLife("hours");
  const index = await getPriceIndex();
  return index.find((s) => s.itemKey === itemKey) ?? null;
}

export async function searchPrices(filter: { q?: string; category?: PriceCategory }) {
  const q = filter.q?.toLowerCase();
  return (await getPriceIndex()).filter(
    (s) =>
      (!filter.category || s.category === filter.category) &&
      (!q || s.itemName.toLowerCase().includes(q) || s.location.toLowerCase().includes(q)),
  );
}

export async function checkQuote(itemName: string, location: string, amount: number) {
  const stat = await getPriceStat(priceItemKey(itemName, location));
  return { stat, ...judgeQuote(amount, stat) };
}

/** Reports this user made in the last 24 hours (rolling window). */
export async function reportsInLastDay(userId: string, now = new Date()) {
  return db.priceReport.count({ where: { userId, createdAt: { gt: new Date(now.getTime() - 86_400_000) } } });
}

export async function reportPrice(userId: string, input: ReportPriceInput) {
  const used = await reportsInLastDay(userId);
  if (used >= DAILY_REPORT_LIMIT) {
    throw new HttpError(429, "RATE_LIMITED", `You can add ${DAILY_REPORT_LIMIT} reports a day. Try again tomorrow`);
  }
  const itemKey = priceItemKey(input.itemName, input.location);
  const report = await db.priceReport.create({ data: { ...input, itemKey, userId }, select: { id: true } });
  // Route handlers can't use updateTag; expire immediately so the next lookup is fresh.
  revalidateTag(PRICES_TAG, { expire: 0 });
  revalidateTag(itemTag(itemKey), { expire: 0 });
  return { id: report.id, itemKey, remainingToday: DAILY_REPORT_LIMIT - used - 1 };
}
