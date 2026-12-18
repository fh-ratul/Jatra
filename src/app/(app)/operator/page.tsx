import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ListingsSection } from "@/components/operator/listings-section";
import { OperatorIntro } from "@/components/operator/operator-intro";
import { ProviderForm } from "@/components/operator/provider-form";
import { ProviderStatusCard } from "@/components/operator/provider-status";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { priceCategoryFor } from "@/lib/domain/listing-price-hint";
import { getPriceIndex } from "@/lib/price-index";
import { serverApi } from "@/lib/server-api";
import type { ListingView, ProviderView } from "@/lib/view-types";

export const metadata: Metadata = { title: "For operators" };

async function Operator() {
  await connection();
  const provider = await serverApi<ProviderView | null>("/api/providers/me");
  // Keyed by status so the form resets to the saved values after a review changes it.
  const form = <ProviderForm key={provider ? `${provider.id}-${provider.status}` : "new"} provider={provider ?? undefined} />;

  if (!provider) {
    return (
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_26rem]">
        <OperatorIntro />
        {form}
      </div>
    );
  }

  const [listings, index] = await Promise.all([
    serverApi<ListingView[]>("/api/operator/listings"),
    // The price hint is a nice-to-have: the page works without it.
    getPriceIndex().catch(() => []),
  ]);
  const prices = index.filter((s) => s.category === priceCategoryFor[provider.type]);
  // Phone: status, listings, details. Desktop: listings on the left, status and details on the right.
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_24rem] lg:grid-rows-[auto_1fr]">
      <div className="lg:col-start-2 lg:row-start-1">
        <ProviderStatusCard provider={provider} />
      </div>
      <div className="lg:col-start-1 lg:row-span-2 lg:row-start-1">
        <ListingsSection type={provider.type} providerStatus={provider.status} listings={listings} prices={prices} />
      </div>
      <div className="lg:col-start-2 lg:row-start-2">{form}</div>
    </div>
  );
}

export default function OperatorPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Buses, cottages, boats"
        title="For operators"
        description="Run buses, cottages or boat trips? List them on Jatra and groups of friends can book you for their trip"
      />
      <Suspense
        fallback={
          <div className="grid items-start gap-6 lg:grid-cols-[1fr_26rem]">
            <Skeleton className="h-72 rounded-2xl" />
            <Skeleton className="h-[30rem] rounded-2xl" />
          </div>
        }
      >
        <Operator />
      </Suspense>
    </div>
  );
}
