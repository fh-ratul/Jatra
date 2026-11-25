import type { Metadata } from "next";
import { DisruptionForm } from "@/components/admin/disruption-form";
import { DisruptionBadge, SeverityBadge } from "@/components/shared/badges";
import { PageHeader } from "@/components/shared/page-header";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateRange, formatShortDate } from "@/lib/format";
import { getSampleDisruptions } from "@/lib/sample-data";

export const metadata: Metadata = { title: "Disruptions" };

export default function AdminDisruptionsPage() {
  // Phase 2: requireAdmin(); Phase 4: disruptions service.
  const disruptions = getSampleDisruptions();
  return (
    <div className="space-y-8">
      <PageHeader title="Disruptions" description="Admin only. Posting one re-plans every trip it touches." />
      <div className="grid items-start gap-6 lg:grid-cols-[22rem_1fr]">
        <DisruptionForm />
        <section className="rounded-xl border bg-card">
          <h2 className="border-b px-4 py-3 font-semibold">Posted</h2>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Place &amp; dates</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead className="pr-4 text-right">Impact</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {disruptions.map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="pl-4 whitespace-normal">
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
                  <TableCell className="pr-4 text-right text-sm">
                    {d.affectedItems === 0 ? (
                      <span className="text-muted-foreground">No trips affected</span>
                    ) : (
                      <span className="tabular-nums">
                        {d.affectedItems} stops · {d.affectedTrips} {d.affectedTrips === 1 ? "trip" : "trips"}
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      </div>
    </div>
  );
}
