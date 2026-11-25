import type { Metadata } from "next";
import { Luggage } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { CreateTripDialog } from "@/components/trips/create-trip-dialog";
import { JoinTripDialog } from "@/components/trips/join-trip-dialog";
import { TripCard } from "@/components/trips/trip-card";
import { getSampleCurrentUser, getSampleTrips } from "@/lib/sample-data";

export const metadata: Metadata = { title: "Your trips" };

export default function DashboardPage() {
  const user = getSampleCurrentUser();
  const trips = getSampleTrips();
  const firstName = user.name.split(" ")[0];

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Hi ${firstName}, where to next?`}
        description="Trips you own or were invited to."
        actions={
          <>
            <JoinTripDialog />
            <CreateTripDialog />
          </>
        }
      />
      {trips.length === 0 ? (
        <EmptyState
          icon={Luggage}
          title="No trips yet"
          description="Create a trip and invite your group, or join one with a code."
          action={<CreateTripDialog />}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {trips.map((trip) => (
            <TripCard key={trip.id} trip={trip} />
          ))}
        </div>
      )}
    </div>
  );
}
