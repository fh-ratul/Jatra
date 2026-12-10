import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { OperatorIntro } from "@/components/operator/operator-intro";
import { ProviderForm } from "@/components/operator/provider-form";
import { ProviderStatusCard } from "@/components/operator/provider-status";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { serverApi } from "@/lib/server-api";
import type { ProviderView } from "@/lib/view-types";

export const metadata: Metadata = { title: "For operators" };

async function Operator() {
  await connection();
  const provider = await serverApi<ProviderView | null>("/api/providers/me");
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_26rem]">
      {provider ? <ProviderStatusCard provider={provider} /> : <OperatorIntro />}
      {/* Keyed by status so the form resets to the saved values after a review changes it. */}
      <ProviderForm key={provider ? `${provider.id}-${provider.status}` : "new"} provider={provider ?? undefined} />
    </div>
  );
}

export default function OperatorPage() {
  return (
    <div className="space-y-8">
      <PageHeader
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
