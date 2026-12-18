import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Store } from "lucide-react";
import { ProviderReviewCard } from "@/components/admin/provider-review-card";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { requirePageAdmin, serverApi } from "@/lib/server-api";
import type { AdminProviderView, ProviderStatus } from "@/lib/view-types";

export const metadata: Metadata = { title: "Operators" };

const sections: { status: ProviderStatus; title: string; empty?: string }[] = [
  { status: "PENDING", title: "Waiting for review", empty: "Nothing to review. New registrations show up here" },
  { status: "APPROVED", title: "Approved" },
  { status: "SUSPENDED", title: "Suspended or declined" },
];

async function Operators() {
  await connection();
  // Sequential on purpose: for a non-admin the API's 403 would otherwise beat the not-found page.
  await requirePageAdmin();
  const providers = await serverApi<AdminProviderView[]>("/api/admin/providers");

  if (providers.length === 0) {
    return (
      <EmptyState
        icon={Store}
        title="No operators yet"
        description="When a bus company, guesthouse or tour guide registers, they wait here for your approval"
      />
    );
  }

  return (
    <div className="space-y-10">
      {sections.map(({ status, title, empty }) => {
        const group = providers.filter((p) => p.status === status);
        if (group.length === 0 && !empty) return null;
        return (
          <section key={status} aria-labelledby={`ops-${status}`} className="space-y-4">
            <h2 id={`ops-${status}`} className="flex items-baseline gap-2 text-lg font-bold tracking-[-0.025em]">
              {title}
              <span className="text-sm font-normal text-muted-foreground tabular-nums">{group.length}</span>
            </h2>
            {group.length === 0 ? (
              <p className="rounded-2xl border border-dashed bg-card/60 px-5 py-6 text-sm text-muted-foreground">{empty}</p>
            ) : (
              <div className="grid gap-4 xl:grid-cols-2">
                {group.map((p) => (
                  <ProviderReviewCard key={p.id} provider={p} />
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

export default function AdminProvidersPage() {
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Admin" title="Operators" description="Approve a business before travellers can book it" />
      <Suspense
        fallback={
          <div className="grid gap-4 xl:grid-cols-2">
            <Skeleton className="h-56 rounded-2xl" />
            <Skeleton className="h-56 rounded-2xl" />
          </div>
        }
      >
        <Operators />
      </Suspense>
    </div>
  );
}
