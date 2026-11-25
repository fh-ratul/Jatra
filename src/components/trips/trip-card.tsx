import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PeopleStack } from "@/components/shared/person-avatar";
import { RoleBadge } from "@/components/shared/badges";
import { TripCover } from "@/components/trips/trip-cover";
import { formatBDT, formatDateRange, tripDayCount } from "@/lib/format";
import type { TripSummary } from "@/lib/view-types";

function VotesOpen({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className="flex items-center gap-1.5 text-sm text-warning-foreground">
      <span className="size-1.5 rounded-full bg-[#e0b155]" aria-hidden="true" />
      {count} {count === 1 ? "vote" : "votes"} open
    </span>
  );
}

export function TripCard({ trip, index = 0 }: { trip: TripSummary; index?: number }) {
  const days = tripDayCount(trip.startDate, trip.endDate);
  return (
    <Link
      href={`/trips/${trip.id}`}
      style={{ "--i": index } as React.CSSProperties}
      className="group animate-enter flex flex-col overflow-hidden rounded-2xl border bg-card outline-none transition-[border-color,box-shadow] duration-200 hover:border-foreground/15 hover:shadow-[0_12px_32px_-16px_rgb(31_27_22/0.25)] focus-visible:ring-3 focus-visible:ring-ring"
    >
      <TripCover tripId={trip.id} destination={trip.destination} sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw" className="aspect-[3/2]" />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-[17px] font-medium">{trip.name}</h2>
            <p className="truncate text-sm text-muted-foreground">
              {trip.destination} · {formatDateRange(trip.startDate, trip.endDate)} · {days} days
            </p>
          </div>
          <RoleBadge role={trip.myRole} />
        </div>
        <div className="mt-auto flex items-center justify-between gap-3 pt-2">
          <PeopleStack people={trip.members} size="default" />
          <VotesOpen count={trip.openProposals} />
          {trip.openProposals === 0 ? (
            <span className="text-sm text-muted-foreground tabular-nums">{formatBDT(trip.totalSpent)} spent</span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}

export function UpNextCard({ trip, daysAway }: { trip: TripSummary; daysAway: number }) {
  const days = tripDayCount(trip.startDate, trip.endDate);
  const when = daysAway <= 0 ? "Happening now" : daysAway === 1 ? "Tomorrow" : `In ${daysAway} days`;
  return (
    <Link
      href={`/trips/${trip.id}`}
      className="group animate-enter grid overflow-hidden rounded-3xl border bg-card outline-none transition-[border-color,box-shadow] duration-200 hover:border-foreground/15 hover:shadow-[0_16px_40px_-20px_rgb(31_27_22/0.3)] focus-visible:ring-3 focus-visible:ring-ring lg:grid-cols-[1.35fr_1fr]"
    >
      <TripCover
        tripId={trip.id}
        destination={trip.destination}
        priority
        sizes="(min-width: 1024px) 640px, 100vw"
        className="aspect-[16/10] lg:aspect-auto lg:min-h-[340px]"
      />
      <div className="flex flex-col gap-6 p-6 sm:p-8">
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Up next · <span className="text-foreground">{when}</span>
          </p>
          <h2 className="font-display text-[40px] leading-[1.05]">{trip.name}</h2>
          <p className="text-[15px] text-muted-foreground">
            {trip.destination} · {formatDateRange(trip.startDate, trip.endDate)} · {days} days
          </p>
        </div>
        <dl className="grid grid-cols-3 gap-4 border-y py-5">
          <div>
            <dt className="text-sm text-muted-foreground">Stops</dt>
            <dd className="text-2xl font-medium tabular-nums">{trip.itemCount}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">Votes open</dt>
            <dd className={trip.openProposals > 0 ? "text-2xl font-medium text-warning-foreground tabular-nums" : "text-2xl font-medium tabular-nums"}>
              {trip.openProposals}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">Spent</dt>
            <dd className="text-2xl font-medium tabular-nums">{formatBDT(trip.totalSpent)}</dd>
          </div>
        </dl>
        <div className="mt-auto flex items-center justify-between">
          <PeopleStack people={trip.members} size="default" />
          <span className="flex items-center gap-1.5 text-sm font-medium transition-colors group-hover:text-accent">
            Open trip <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}
