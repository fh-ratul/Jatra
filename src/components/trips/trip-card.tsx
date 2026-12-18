import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PeopleStack } from "@/components/shared/person-avatar";
import { RoleBadge } from "@/components/shared/badges";
import { TripCover } from "@/components/trips/trip-cover";
import { DayRoute, type RouteStop } from "@/components/trips/day-route";
import { tripPhase, phaseLabel, type TripPhase } from "@/lib/domain/trip-timing";
import { formatBDT, formatDateRange, formatLongDate, roleLabel, tripDayCount, tripDayDate } from "@/lib/format";
import { cn } from "@/lib/utils";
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

export function TripCard({ trip, today, index = 0 }: { trip: TripSummary; today: string; index?: number }) {
  const days = tripDayCount(trip.startDate, trip.endDate);
  const phase = tripPhase(trip, today);
  return (
    <Link
      href={`/trips/${trip.id}`}
      style={{ "--i": index } as React.CSSProperties}
      className="group animate-enter flex flex-col overflow-hidden rounded-3xl border bg-card outline-none transition-[border-color,box-shadow,translate] duration-300 ease-(--ease-out-soft) hover:-translate-y-0.5 hover:border-foreground/15 hover:shadow-[0_12px_32px_-16px_rgb(15_38_33/0.25)] focus-visible:ring-3 focus-visible:ring-ring"
    >
      <div className="relative isolate">
        <TripCover
          tripId={trip.id}
          destination={trip.destination}
          sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
          className={cn(
            "aspect-[3/2] [&_img]:transition-[scale,filter] [&_img]:duration-500 [&_img]:ease-(--ease-out-soft) group-hover:[&_img]:scale-[1.04]",
            phase.kind === "past" && "[&_img]:saturate-[0.35] group-hover:[&_img]:saturate-100",
          )}
        />
        <span
          className={cn(
            "absolute top-3 left-3 flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold backdrop-blur-md",
            phase.kind === "past" ? "bg-black/35 text-white" : "bg-card/90 text-foreground",
          )}
        >
          {phase.kind !== "past" ? <span aria-hidden="true" className="size-1.5 rounded-full bg-route" /> : null}
          {phase.kind === "past" ? "Memories" : phaseLabel(phase)}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-xl font-bold tracking-[-0.03em]">{trip.name}</h2>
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

function Countdown({ phase }: { phase: TripPhase }) {
  if (phase.kind === "upcoming") {
    return (
      <>
        <span className="font-display text-[64px] leading-[0.85] sm:text-[88px]">{phase.daysToGo}</span>
        <span className="text-base font-semibold">{phase.daysToGo === 1 ? "day to go" : "days to go"}</span>
      </>
    );
  }
  if (phase.kind === "now") {
    return (
      <>
        <span className="font-display text-[64px] leading-[0.85] sm:text-[88px]">Day {phase.day}</span>
        <span className="text-base font-semibold">of {phase.of}, happening now</span>
      </>
    );
  }
  return <span className="text-base font-semibold">Last trip</span>;
}

/** The trip that matters most right now: big photo with a countdown, its days as a route, the numbers. */
export function UpNextCard({ trip, today }: { trip: TripSummary; today: string }) {
  const days = tripDayCount(trip.startDate, trip.endDate);
  const phase = tripPhase(trip, today);
  const stops: RouteStop[] = Array.from({ length: days }, (_, i) => {
    const date = tripDayDate(trip.startDate, i + 1);
    return {
      label: i === days - 1 ? trip.destination : `Day ${i + 1}`,
      detail: formatLongDate(date).replace(",", ""),
      tone: i === days - 1 ? "end" : date === today ? "today" : undefined,
    };
  });
  return (
    <Link
      href={`/trips/${trip.id}`}
      className="group animate-enter grid overflow-hidden rounded-[28px] border bg-card outline-none transition-[border-color,box-shadow,translate] duration-300 ease-(--ease-out-soft) hover:-translate-y-0.5 hover:border-foreground/15 hover:shadow-[0_16px_40px_-20px_rgb(15_38_33/0.3)] focus-visible:ring-3 focus-visible:ring-ring lg:grid-cols-[1.25fr_1fr]"
    >
      <div className="relative isolate">
        <TripCover
          tripId={trip.id}
          destination={trip.destination}
          priority
          sizes="(min-width: 1024px) 640px, 100vw"
          className="aspect-[16/10] h-full lg:aspect-auto lg:min-h-[380px]"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#0f2621]/75 via-[#0f2621]/10 to-transparent" />
        <p className="absolute bottom-5 left-5 flex flex-col text-white sm:bottom-7 sm:left-7">
          <Countdown phase={phase} />
        </p>
      </div>
      <div className="flex flex-col gap-6 p-6 sm:p-8">
        <div className="space-y-3">
          <p className="eyebrow flex items-center gap-2">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-route" />
            {phase.kind === "past" ? "Last trip" : phase.kind === "now" ? "On the road" : "Up next"} · {roleLabel[trip.myRole]}
          </p>
          <h2 className="font-display text-[44px] leading-[0.95]">{trip.name}</h2>
          <p className="text-[15px] text-muted-foreground">
            {trip.destination} · {formatDateRange(trip.startDate, trip.endDate)} · {days} days
          </p>
        </div>
        <DayRoute stops={stops} className="py-1" />
        <dl className="grid grid-cols-3 gap-4 border-y py-5">
          <div>
            <dt className="eyebrow">Stops</dt>
            <dd className="mt-1 font-display text-2xl tabular-nums sm:text-3xl">{trip.itemCount}</dd>
          </div>
          <div>
            <dt className="eyebrow">Votes open</dt>
            <dd className={trip.openProposals > 0 ? "mt-1 font-display text-2xl text-warning-foreground tabular-nums sm:text-3xl" : "mt-1 font-display text-2xl tabular-nums sm:text-3xl"}>
              {trip.openProposals}
            </dd>
          </div>
          <div>
            <dt className="eyebrow">Spent</dt>
            <dd className="mt-1 font-display text-2xl tabular-nums sm:text-3xl">{formatBDT(trip.totalSpent)}</dd>
          </div>
        </dl>
        <div className="mt-auto flex items-center justify-between">
          <PeopleStack people={trip.members} size="default" />
          <span className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-ink-foreground transition-colors group-hover:bg-route group-hover:text-ink">
            Open trip <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}
