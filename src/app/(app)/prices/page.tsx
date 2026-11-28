import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { PriceIndex } from "@/components/prices/price-index";
import { Skeleton } from "@/components/ui/skeleton";
import { requirePageUser } from "@/server/session";
import { getPriceIndex, reportsInLastDay } from "@/server/services/prices";

export const metadata: Metadata = { title: "Fair prices" };

async function Prices() {
  await connection();
  const user = await requirePageUser();
  // The index itself is cached ('use cache' + cacheTag) and refreshed when someone reports a price.
  const [stats, usedToday] = await Promise.all([getPriceIndex(), reportsInLastDay(user.id)]);
  return <PriceIndex stats={stats} usedToday={usedToday} />;
}

export default function PricesPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Fair-price index"
        description="What travellers actually paid, so you know a fair CNG, boat or hotel price before you haggle"
      />
      <Suspense
        fallback={
          <div className="space-y-6">
            <Skeleton className="h-52 rounded-2xl" />
            <Skeleton className="h-80 rounded-2xl" />
          </div>
        }
      >
        <Prices />
      </Suspense>
    </div>
  );
}
