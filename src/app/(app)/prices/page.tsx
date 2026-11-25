import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { PriceIndex } from "@/components/prices/price-index";
import { SAMPLE_REPORTS_TODAY, getSamplePriceStats } from "@/lib/sample-data";

export const metadata: Metadata = { title: "Fair prices" };

export default function PricesPage() {
  // Phase 6: cached stats from the prices service ('use cache' + cacheTag).
  const stats = getSamplePriceStats();
  return (
    <div className="space-y-8">
      <PageHeader
        title="Fair-price index"
        description="What travellers actually paid, so you know a fair CNG, boat or hotel price before you haggle."
      />
      <PriceIndex stats={stats} usedToday={SAMPLE_REPORTS_TODAY} />
    </div>
  );
}
