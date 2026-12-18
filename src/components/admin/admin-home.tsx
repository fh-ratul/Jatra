import Link from "next/link";
import { ArrowRight, CloudRain, ShieldCheck, Store } from "lucide-react";
import { DisruptionBadge, SeverityBadge } from "@/components/shared/badges";
import { TripCard } from "@/components/trips/trip-card";
import { firstName, greeting } from "@/lib/domain/trip-timing";
import { formatDateRange, formatLongDate, formatRelative, providerTypeLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AdminOverview, AdminProviderView, DisruptionView, TripSummary } from "@/lib/view-types";

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

/** A headline number on the dark panel, with what changed this week underneath. */
function Pulse({ label, value, detail }: { label: string; value: number; detail: string }) {
  return (
    <div className="space-y-2 border-t border-white/15 pt-4">
      <p className="eyebrow text-ink-foreground/65">{label}</p>
      <p className="font-display text-[44px] leading-none tabular-nums sm:text-[56px]">{value.toLocaleString("en-BD")}</p>
      <p className="text-sm text-ink-foreground/70">{detail}</p>
    </div>
  );
}

function Figure({ label, value, tone }: { label: string; value: number; tone?: "amber" | "red" }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-3">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "font-display text-2xl tabular-nums",
          tone === "amber" && value > 0 && "text-warning-foreground",
          tone === "red" && value > 0 && "text-destructive",
        )}
      >
        {value.toLocaleString("en-BD")}
      </dd>
    </div>
  );
}

function Panel({ title, href, action, children }: { title: string; href: string; action: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col rounded-2xl border bg-card">
      <div className="flex items-center justify-between gap-3 border-b px-5 py-4">
        <h2 className="text-lg font-bold tracking-[-0.025em]">{title}</h2>
        <Link href={href} className="flex items-center gap-1 text-sm font-semibold text-route-ink hover:underline">
          {action} <ArrowRight className="size-4" />
        </Link>
      </div>
      {children}
    </section>
  );
}

/**
 * The admin's home: a control room, not a trip planner. Platform numbers on a dark panel, then
 * the work that needs an admin (operators to review, disruptions in effect), then their own trips.
 */
export function AdminHome({
  name,
  hour,
  today,
  now,
  overview,
  pending,
  disruptions,
  trips,
}: {
  name: string;
  hour: number;
  today: string;
  now: string;
  overview: AdminOverview;
  pending: AdminProviderView[];
  disruptions: DisruptionView[];
  trips: TripSummary[];
}) {
  const inEffect = disruptions.filter((d) => d.endDate.slice(0, 10) >= today);
  const status =
    overview.operators.pending > 0
      ? `${plural(overview.operators.pending, "operator is", "operators are")} waiting for review`
      : "Nothing waiting for review";
  return (
    <div className="space-y-10">
      <section className="animate-enter relative isolate overflow-hidden rounded-[28px] bg-ink px-6 py-8 text-ink-foreground sm:px-10 sm:py-10">
        {/* The route motif, large and faint: this is the network the admin looks after. */}
        <svg aria-hidden="true" viewBox="0 0 600 220" className="absolute -right-10 -bottom-6 -z-10 w-[640px] max-w-none opacity-[0.14]">
          <path d="M10 200 C 160 200, 200 60, 330 90 S 520 30, 590 20" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="6 10" />
          <circle cx="10" cy="200" r="9" fill="currentColor" />
          <circle cx="330" cy="90" r="7" fill="currentColor" />
          <circle cx="590" cy="20" r="11" className="fill-route" />
        </svg>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <p className="eyebrow flex items-center gap-2 text-ink-foreground/70">
              <ShieldCheck className="size-3.5 text-route" /> Admin · {formatLongDate(today).replace(",", "")} · Dhaka
            </p>
            <h1 className="font-display text-[44px] leading-[0.95] sm:text-[64px]">Jatra today</h1>
            <p className="max-w-xl text-base text-ink-foreground/75">
              {greeting(hour)}, {firstName(name)}. {status}
              {inEffect.length > 0 ? `, and ${plural(inEffect.length, "disruption is", "disruptions are")} in effect` : ""}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/providers"
              className="pressable inline-flex h-10 items-center gap-2 rounded-full bg-route px-4 text-sm font-semibold text-ink hover:bg-[#ff9a3d]"
            >
              <Store className="size-4" /> Review operators
            </Link>
            <Link
              href="/admin/disruptions"
              className="pressable inline-flex h-10 items-center gap-2 rounded-full border border-white/25 px-4 text-sm font-semibold hover:bg-white/10"
            >
              <CloudRain className="size-4" /> Post a disruption
            </Link>
          </div>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
          <Pulse label="People" value={overview.users.total} detail={`+${overview.users.joinedThisWeek} this week`} />
          <Pulse label="Trips" value={overview.trips.total} detail={`${overview.trips.ongoing} on the road, ${overview.trips.upcoming} coming up`} />
          <Pulse label="Bookings" value={overview.bookings.confirmed} detail={`+${overview.bookings.thisWeek} this week`} />
          <Pulse label="Open departures" value={overview.listings.openSlots} detail={`on ${plural(overview.listings.activeListings, "listing", "listings")}`} />
        </div>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1fr_18rem]">
        <Panel title="Waiting for review" href="/admin/providers" action="All operators">
          {pending.length === 0 ? (
            <p className="px-5 py-8 text-sm text-muted-foreground">No new operators. Registrations show up here</p>
          ) : (
            <ul className="divide-y">
              {pending.slice(0, 4).map((p) => (
                <li key={p.id}>
                  <Link href="/admin/providers" className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-muted/50">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-warning text-warning-foreground">
                      <Store className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{p.name}</span>
                      <span className="block truncate text-sm text-muted-foreground">
                        {providerTypeLabel[p.type]} in {p.area} · {p.owner.name}
                      </span>
                    </span>
                    <span className="eyebrow shrink-0">{formatRelative(p.createdAt, new Date(now))}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Disruptions in effect" href="/admin/disruptions" action="Post or see all">
          {inEffect.length === 0 ? (
            <p className="px-5 py-8 text-sm text-muted-foreground">All clear. Post one when weather or a strike hits a place</p>
          ) : (
            <ul className="divide-y">
              {inEffect.slice(0, 4).map((d) => (
                <li key={d.id} className="space-y-1.5 px-5 py-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{d.location}</span>
                    <DisruptionBadge type={d.type} />
                    <SeverityBadge severity={d.severity} />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {formatDateRange(d.startDate, d.endDate)} · {plural(d.affectedTrips, "trip", "trips")} re-planned
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <section className="rounded-2xl border bg-card px-5 py-2">
          <h2 className="eyebrow pt-3 pb-1">Marketplace</h2>
          <dl className="divide-y">
            <Figure label="Approved operators" value={overview.operators.approved} />
            <Figure label="Waiting for review" value={overview.operators.pending} tone="amber" />
            <Figure label="Suspended" value={overview.operators.suspended} tone="red" />
            <Figure label="Votes open on trips" value={overview.votes.open} />
            <Figure label="Price reports this week" value={overview.priceReports.thisWeek} />
          </dl>
        </section>
      </div>

      {trips.length > 0 ? (
        <section aria-labelledby="admin-trips" className="space-y-5">
          <h2 id="admin-trips" className="eyebrow">
            Your own trips
          </h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {trips.map((trip, i) => (
              <TripCard key={trip.id} trip={trip} today={today} index={i} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
