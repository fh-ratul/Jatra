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
import { requirePageUser } from "@/server/session";
import { listTripsForUser } from "@/server/services/trips";

export const metadata: Metadata = { title: "Trips" };

function daysUntil(date: string, today: string) {
  return Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000);
}

function whenLabel(trip: { startDate: string; endDate: string }, today: string) {
  if (trip.endDate < today) return "Last trip";
  if (trip.startDate <= today) return "Happening now";
  const days = daysUntil(trip.startDate, today);
  return days === 1 ? "Up next · tomorrow" : `Up next · in ${days} days`;
}

async function Trips() {
  await connection();
  const user = await requirePageUser();
  const today = new Date().toISOString().slice(0, 10);
  // Upcoming and ongoing trips first (nearest first), then past trips.
  const all = await listTripsForUser(user.id);
  const trips = [...all.filter((t) => t.endDate >= today), ...all.filter((t) => t.endDate < today).reverse()];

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
      <UpNextCard trip={next} when={whenLabel(next, today)} />
      {rest.length > 0 ? (
        <section className="space-y-5">
          <h2 className="text-sm font-medium text-muted-foreground">More trips</h2>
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
