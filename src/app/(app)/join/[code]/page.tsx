import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, MapPin, TicketX } from "lucide-react";
import { JoinButton } from "@/components/trips/join-button";
import { PeopleStack } from "@/components/shared/person-avatar";
import { TripCover } from "@/components/trips/trip-cover";
import { EmptyState } from "@/components/shared/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { formatDateRange, roleLabel } from "@/lib/format";
import { getSampleInvite } from "@/lib/sample-data";

export const metadata: Metadata = { title: "Join a trip" };

export default async function JoinPage({ params }: PageProps<"/join/[code]">) {
  const { code } = await params;
  // Phase 3: look up the invite by code (valid / expired / revoked / unknown).
  const invite = getSampleInvite(decodeURIComponent(code));

  if (invite.status !== "valid") {
    return (
      <div className="mx-auto max-w-md py-10">
        <EmptyState
          icon={TicketX}
          title={invite.status === "expired" ? "This invite has expired" : "We couldn't find that invite"}
          description={
            invite.status === "expired"
              ? "Ask the trip owner for a new code."
              : "Check the code for typos. Codes are 8 letters and numbers."
          }
          action={
            <Link href="/dashboard" className={buttonVariants({ variant: "outline" })}>
              Back to my trips
            </Link>
          }
        />
      </div>
    );
  }

  const { trip } = invite;
  return (
    <div className="mx-auto max-w-md py-6">
      <div className="animate-enter overflow-hidden rounded-3xl border bg-card shadow-[0_16px_40px_-24px_rgb(31_27_22/0.3)]">
        <TripCover tripId={trip.id} destination={trip.destination} priority sizes="448px" className="aspect-[16/9]" />
        <div className="space-y-6 p-6">
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">{invite.invitedBy} invited you to</p>
          <h1 className="font-display text-4xl leading-[1.05]">{trip.name}</h1>
        </div>
        <div className="space-y-2 text-sm">
          <p className="flex items-center gap-2">
            <MapPin className="size-4 text-muted-foreground" /> {trip.destination}
          </p>
          <p className="flex items-center gap-2">
            <CalendarDays className="size-4 text-muted-foreground" /> {formatDateRange(trip.startDate, trip.endDate)}
          </p>
          <div className="flex items-center gap-2 pt-1">
            <PeopleStack people={trip.members} size="default" />
            <span className="text-muted-foreground">{trip.members.length} going</span>
          </div>
        </div>
        <p className="rounded-lg bg-muted px-3 py-2 text-sm">
          You&apos;ll join as <span className="font-medium">{roleLabel[invite.role].toLowerCase()}</span>
          {invite.role === "VIEWER" ? ": you can follow the plan and see expenses" : ": you can plan stops and add expenses"}
        </p>
        <JoinButton tripId={trip.id} tripName={trip.name} />
        </div>
      </div>
    </div>
  );
}
