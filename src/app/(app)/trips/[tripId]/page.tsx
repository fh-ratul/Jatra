import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { cache, Suspense, ViewTransition } from "react";
import { ArrowLeft, UserPlus } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { PeopleStack } from "@/components/shared/person-avatar";
import { OffersView } from "@/components/booking/offers-view";
import { ExpensesView } from "@/components/expenses/expenses-view";
import { ItineraryView } from "@/components/itinerary/itinerary-view";
import { MembersView } from "@/components/members/members-view";
import { ProposalsView } from "@/components/proposals/proposals-view";
import { TripCover } from "@/components/trips/trip-cover";
import { DayRoute } from "@/components/trips/day-route";
import { TripTabs } from "@/components/trips/trip-tabs";
import { tripPlaces } from "@/lib/domain/trip-places";
import { phaseLabel, tripPhase } from "@/lib/domain/trip-timing";
import { dhakaDate, formatDateRange, roleLabel, tripDayCount, tripDayDate } from "@/lib/format";
import { getPriceIndex } from "@/lib/price-index";
import { atLeast } from "@/lib/roles";
import { getMe, serverApi } from "@/lib/server-api";
import { parseTripTab } from "@/lib/trip-tabs";
import type { BookingView, TripDetail } from "@/lib/view-types";

/** One API call per request, shared by the tab title and the page (404 for non-members). */
const getTrip = cache((tripId: string) => serverApi<TripDetail>(`/api/trips/${encodeURIComponent(tripId)}`));

// Only members see the trip name in the tab title (the API 404s everyone else).
export async function generateMetadata({ params }: PageProps<"/trips/[tripId]">): Promise<Metadata> {
  const { tripId } = await params;
  return { title: (await getTrip(tripId)).name };
}

function TripSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading trip">
      <Skeleton className="h-72 w-full rounded-3xl" />
      <Skeleton className="h-9 w-80" />
      <Skeleton className="h-80 w-full rounded-2xl" />
    </div>
  );
}

export default function TripPage(props: PageProps<"/trips/[tripId]">) {
  return (
    <div className="space-y-5">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 rounded-md text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" strokeWidth={1.75} /> All trips
      </Link>
      <Suspense
        fallback={
          <ViewTransition exit="skeleton-out" default="none">
            <TripSkeleton />
          </ViewTransition>
        }
      >
        <ViewTransition enter="content-in" default="none">
          <TripContent {...props} />
        </ViewTransition>
      </Suspense>
    </div>
  );
}

async function TripContent({ params, searchParams }: PageProps<"/trips/[tripId]">) {
  const { tripId } = await params;
  const { tab } = await searchParams;
  await connection();
  // In parallel: the API answers 404 for a missing trip or a non-member, which shows not-found.
  // The price index (fair-price badges) and bookings are extras: the trip shows without them.
  const [{ user: me }, trip, bookings, prices] = await Promise.all([
    getMe(),
    getTrip(tripId),
    serverApi<BookingView[]>(`/api/trips/${encodeURIComponent(tripId)}/bookings`).catch((): BookingView[] => []),
    getPriceIndex().catch(() => []),
  ]);
  const now = new Date().toISOString();
  const initialTab = parseTripTab(tab);
  const dayCount = tripDayCount(trip.startDate, trip.endDate);
  const canEdit = atLeast(trip.myRole, "EDITOR");
  const isOwner = trip.myRole === "OWNER";
  const openProposals = trip.proposals.filter((p) => p.status === "OPEN").length;
  const today = dhakaDate();
  const phase = tripPhase(trip, today);
  // The days as stops on the banner: stop counts, today, days with an affected stop, the destination.
  const route = Array.from({ length: dayCount }, (_, i) => {
    const day = i + 1;
    const items = trip.items.filter((item) => item.day === day && item.status !== "CANCELLED");
    const date = tripDayDate(trip.startDate, day);
    return {
      label: `Day ${day}`,
      detail: items.length === 1 ? "1 stop" : `${items.length} stops`,
      tone: items.some((item) => item.status === "AFFECTED")
        ? ("affected" as const)
        : date === today
          ? ("today" as const)
          : day === dayCount
            ? ("end" as const)
            : undefined,
      href: `/trips/${trip.id}?tab=itinerary#day-${day}`,
    };
  });

  return (
    <div className="space-y-8">
      <header className="relative isolate overflow-hidden rounded-[28px] bg-ink text-white">
        <TripCover
          tripId={trip.id}
          destination={trip.destination}
          priority
          sizes="(min-width: 1152px) 1104px, 100vw"
          className="absolute inset-0 -z-10"
        />
        {/* Neutral scrim so white text stays readable on any photo */}
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0f2621]/85 via-[#0f2621]/30 to-black/0" />
        <span className="absolute top-5 right-5 flex items-center gap-1.5 rounded-full bg-black/30 px-3 py-1.5 text-sm font-semibold backdrop-blur-md sm:top-7 sm:right-7">
          {phase.kind !== "past" ? <span aria-hidden="true" className="size-1.5 rounded-full bg-route" /> : null}
          {phaseLabel(phase)}
        </span>
        <div className="flex min-h-80 flex-col justify-end gap-6 px-6 pt-20 pb-6 sm:min-h-96 sm:p-10 md:flex-row md:items-end md:justify-between">
          <div className="space-y-4">
            <p className="eyebrow flex items-center gap-2 text-white/80">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-route" />
              {roleLabel[trip.myRole]} · {trip.destination}
            </p>
            <h1 className="font-display text-[52px] leading-[0.92] sm:text-[80px]">{trip.name}</h1>
            <p className="text-[15px] text-white/85">
              {formatDateRange(trip.startDate, trip.endDate)} · {dayCount} days · {trip.members.length} people
            </p>
            <nav aria-label="Jump to a day" className="max-w-xl pt-4">
              <DayRoute stops={route} light />
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-black/20 p-0.5 backdrop-blur-sm">
              <PeopleStack people={trip.members} size="default" />
            </div>
            {isOwner ? (
              <Link
                href={`/trips/${trip.id}?tab=members`}
                className="pressable inline-flex h-10 items-center gap-1.5 rounded-full bg-route px-4 text-sm font-semibold text-ink hover:bg-[#ff9a3d]"
              >
                <UserPlus className="size-4" strokeWidth={1.75} /> Invite
              </Link>
            ) : null}
          </div>
        </div>
      </header>

      <TripTabs
        key={initialTab}
        initialTab={initialTab}
        openProposals={openProposals}
        panels={{
          itinerary: (
            <ItineraryView
              tripId={trip.id}
              tripStart={trip.startDate}
              dayCount={dayCount}
              canEdit={canEdit}
              items={trip.items}
              bookedItemIds={bookings.flatMap((b) => (b.status === "CONFIRMED" && b.itemId ? [b.itemId] : []))}
            />
          ),
          book: (
            <OffersView
              tripId={trip.id}
              tripStart={trip.startDate}
              places={tripPlaces(trip.destination, trip.items.map((i) => i.location))}
              prices={prices}
              meId={me.id}
              bookings={bookings}
              booker={canEdit ? { meId: me.id, members: trip.members } : null}
            />
          ),
          proposals: (
            <ProposalsView
              tripId={trip.id}
              tripStart={trip.startDate}
              canVote={canEdit}
              isOwner={isOwner}
              proposals={trip.proposals}
              now={now}
            />
          ),
          expenses: (
            <ExpensesView
              tripId={trip.id}
              meId={me.id}
              isOwner={isOwner}
              canAdd={canEdit}
              members={trip.members}
              expenses={trip.expenses}
              balances={trip.balances}
              transfers={trip.transfers}
              settlements={trip.settlements}
            />
          ),
          members: (
            <MembersView
              tripId={trip.id}
              tripName={trip.name}
              meId={me.id}
              myRole={trip.myRole}
              members={trip.members}
              invites={trip.invites}
            />
          ),
        }}
      />
    </div>
  );
}
