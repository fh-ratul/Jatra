import Link from "next/link";
import { CalendarDays, MapPin } from "lucide-react";
import { PeopleStack } from "@/components/shared/person-avatar";
import { RoleBadge, ToneBadge } from "@/components/shared/badges";
import { formatBDT, formatDateRange, tripDayCount } from "@/lib/format";
import type { TripSummary } from "@/lib/view-types";

export function TripCard({ trip }: { trip: TripSummary }) {
  const days = tripDayCount(trip.startDate, trip.endDate);
  return (
    <Link
      href={`/trips/${trip.id}`}
      className="group flex flex-col gap-4 rounded-xl border bg-card p-5 transition-colors hover:border-primary/40"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h2 className="truncate text-lg font-semibold group-hover:text-primary">{trip.name}</h2>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="size-3.5" /> {trip.destination}
          </p>
        </div>
        <RoleBadge role={trip.myRole} />
      </div>

      <p className="flex items-center gap-1.5 text-sm">
        <CalendarDays className="size-3.5 text-muted-foreground" />
        {formatDateRange(trip.startDate, trip.endDate)}
        <span className="text-muted-foreground">
          · {days} {days === 1 ? "day" : "days"}
        </span>
      </p>

      <div className="mt-auto flex items-end justify-between gap-3 border-t pt-4">
        <PeopleStack people={trip.members} />
        <div className="flex flex-wrap items-center justify-end gap-2 text-xs text-muted-foreground">
          {trip.openProposals > 0 ? <ToneBadge t="amber">{trip.openProposals} to vote on</ToneBadge> : null}
          <span>{trip.itemCount} stops</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{formatBDT(trip.totalSpent)}</span>
        </div>
      </div>
    </Link>
  );
}
