import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense, ViewTransition } from "react";
import { Luggage } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { CreateTripDialog } from "@/components/trips/create-trip-dialog";
import { JoinTripDialog } from "@/components/trips/join-trip-dialog";
import { TripCard, UpNextCard } from "@/components/trips/trip-card";
import { Skeleton } from "@/components/ui/skeleton";
import { getSampleTrips } from "@/lib/sample-data";

export const metadata: Metadata = { title: "Trips" };

function daysUntil(date: string, now: Date) {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((new Date(`${date}T00:00:00Z`).getTime() - today) / 86_400_000);
}

async function Trips() {
  await connection();
  // Phase 3: trips service for the session user.
  const trips = [...getSampleTrips()].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const now = new Date();

  if (trips.length === 0) {
    return (
      <EmptyState
        icon={Luggage}
        title="No trips yet"
        description="Create a trip and invite your group, or join one with a code"
        action={<CreateTripDialog />}
      />
    );
  }

  const [next, ...rest] = trips;
  return (
    <div className="space-y-12">
      <UpNextCard trip={next} daysAway={daysUntil(next.startDate, now)} />
      {rest.length > 0 ? (
        <section className="space-y-5">
          <h2 className="text-sm font-medium text-muted-foreground">Later</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((trip, i) => (
              <TripCard key={trip.id} trip={trip} index={i + 1} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function TripsSkeleton() {
  return (
    <div className="space-y-12" aria-busy="true" aria-label="Loading trips">
      <Skeleton className="h-[340px] rounded-3xl" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-72 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="space-y-10">
      <PageHeader
        title="Trips"
        description="Everything you're planning with friends, nearest first"
        actions={
          <>
            <JoinTripDialog />
            <CreateTripDialog />
          </>
        }
      />
      <Suspense
        fallback={
          <ViewTransition exit="skeleton-out" default="none">
            <TripsSkeleton />
          </ViewTransition>
        }
      >
        <ViewTransition enter="content-in" default="none">
          <Trips />
        </ViewTransition>
      </Suspense>
    </div>
  );
}
