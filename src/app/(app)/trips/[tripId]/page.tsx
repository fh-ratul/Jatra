import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowLeft, CalendarDays, MapPin, UserPlus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { RoleBadge } from "@/components/shared/badges";
import { PeopleStack } from "@/components/shared/person-avatar";
import { ExpensesView } from "@/components/expenses/expenses-view";
import { ItineraryView } from "@/components/itinerary/itinerary-view";
import { MembersView } from "@/components/members/members-view";
import { ProposalsView } from "@/components/proposals/proposals-view";
import { TripTabs } from "@/components/trips/trip-tabs";
import { formatDateRange, tripDayCount } from "@/lib/format";
import { atLeast } from "@/lib/roles";
import { getSampleCurrentUser, getSampleTrip } from "@/lib/sample-data";
import { parseTripTab } from "@/lib/trip-tabs";

export async function generateMetadata({ params }: PageProps<"/trips/[tripId]">): Promise<Metadata> {
  const { tripId } = await params;
  return { title: getSampleTrip(tripId)?.name ?? "Trip" };
}

function TripSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading trip">
      <Skeleton className="h-9 w-72" />
      <Skeleton className="h-4 w-96 max-w-full" />
      <Skeleton className="h-8 w-full" />
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  );
}

export default function TripPage(props: PageProps<"/trips/[tripId]">) {
  return (
    <div className="space-y-6">
      <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> All trips
      </Link>
      <Suspense fallback={<TripSkeleton />}>
        <TripContent {...props} />
      </Suspense>
    </div>
  );
}

async function TripContent({ params, searchParams }: PageProps<"/trips/[tripId]">) {
  const { tripId } = await params;
  const { tab } = await searchParams;
  // Phase 3: requireTripRole(user.id, tripId, "VIEWER") + trip service.
  const trip = getSampleTrip(tripId);
  if (!trip) notFound();

  const me = getSampleCurrentUser();
  await connection(); // request-time render: "now" must not be baked into a prerender
  const now = new Date().toISOString();
  const initialTab = parseTripTab(tab);
  const dayCount = tripDayCount(trip.startDate, trip.endDate);
  const canEdit = atLeast(trip.myRole, "EDITOR");
  const isOwner = trip.myRole === "OWNER";
  const openProposals = trip.proposals.filter((p) => p.status === "OPEN").length;

  return (
    <>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-semibold">{trip.name}</h1>
            <RoleBadge role={trip.myRole} />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <MapPin className="size-4" /> {trip.destination}
            </span>
            <span className="flex items-center gap-1.5">
              <CalendarDays className="size-4" /> {formatDateRange(trip.startDate, trip.endDate)} · {dayCount} days
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <PeopleStack people={trip.members} />
          {isOwner ? (
            <Link href={`/trips/${trip.id}?tab=members`} className={buttonVariants({ variant: "outline" })}>
              <UserPlus /> Invite
            </Link>
          ) : null}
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
              initialItems={trip.items}
            />
          ),
          proposals: (
            <ProposalsView
              tripStart={trip.startDate}
              canVote={canEdit}
              isOwner={isOwner}
              initialProposals={trip.proposals}
              now={now}
            />
          ),
          expenses: (
            <ExpensesView
              meId={me.id}
              isOwner={isOwner}
              canAdd={canEdit}
              members={trip.members}
              initialExpenses={trip.expenses}
              balances={trip.balances}
              initialTransfers={trip.transfers}
              initialSettlements={trip.settlements}
            />
          ),
          members: (
            <MembersView
              tripName={trip.name}
              meId={me.id}
              myRole={trip.myRole}
              initialMembers={trip.members}
              initialInvites={trip.invites}
            />
          ),
        }}
      />
    </>
  );
}
