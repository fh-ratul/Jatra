import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { CloudSun } from "lucide-react";
import { DisruptionForm } from "@/components/admin/disruption-form";
import { DisruptionBadge, SeverityBadge } from "@/components/shared/badges";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requirePageAdmin, serverApi } from "@/lib/server-api";
import { formatDateRange, formatShortDate } from "@/lib/format";
import type { DisruptionView } from "@/lib/view-types";

export const metadata: Metadata = { title: "Disruptions" };

async function Disruptions() {
  await connection();
  const [, disruptions] = await Promise.all([requirePageAdmin(), serverApi<DisruptionView[]>("/api/disruptions")]);
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[22rem_1fr]">
      <DisruptionForm />
      <section className="rounded-2xl border bg-card">
        <h2 className="border-b px-5 py-4 text-lg font-bold tracking-[-0.025em]">Posted</h2>
        {disruptions.length === 0 ? (
          <div className="p-5">
            <EmptyState icon={CloudSun} title="No disruptions yet" description="Post one and every trip it touches gets re-planned" />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-5">Place &amp; dates</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead className="pr-5 text-right">Impact</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {disruptions.map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="pl-5 whitespace-normal">
                    <p className="font-medium">{d.location}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDateRange(d.startDate, d.endDate)} · posted {formatShortDate(d.createdAt)}
                    </p>
                    {d.note ? <p className="mt-1 text-sm text-muted-foreground">{d.note}</p> : null}
                  </TableCell>
                  <TableCell>
                    <DisruptionBadge type={d.type} />
                  </TableCell>
                  <TableCell>
                    <SeverityBadge severity={d.severity} />
                  </TableCell>
                  <TableCell className="pr-5 text-right text-sm">
                    {d.affectedItems === 0 ? (
                      <span className="text-muted-foreground">No trips affected</span>
                    ) : (
                      <span className="tabular-nums">
                        {d.affectedItems} {d.affectedItems === 1 ? "stop" : "stops"} · {d.affectedTrips}{" "}
                        {d.affectedTrips === 1 ? "trip" : "trips"}
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>
    </div>
  );
}

export default function AdminDisruptionsPage() {
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Admin" title="Disruptions" description="Posting one re-plans every trip it touches" />
      <Suspense
        fallback={
          <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
            <Skeleton className="h-[520px] rounded-2xl" />
            <Skeleton className="h-80 rounded-2xl" />
          </div>
        }
      >
        <Disruptions />
      </Suspense>
    </div>
  );
}
