import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowRight, CalendarDays, MapPin, TicketX } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { PeopleStack } from "@/components/shared/person-avatar";
import { JoinButton } from "@/components/trips/join-button";
import { TripCover } from "@/components/trips/trip-cover";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { serverApi } from "@/lib/server-api";
import { formatDateRange, roleLabel } from "@/lib/format";
import type { InviteLookup } from "@/lib/view-types";

export const metadata: Metadata = { title: "Join a trip" };

const roleCan = {
  OWNER: "you can manage the trip",
  EDITOR: "you can plan stops and add expenses",
  VIEWER: "you can follow the plan and see expenses",
} as const;

async function Invite({ params }: PageProps<"/join/[code]">) {
  await connection();
  const { code } = await params;
  const invite = await serverApi<InviteLookup>(`/api/invites/${encodeURIComponent(decodeURIComponent(code))}`);

  if (invite.status !== "valid") {
    return (
      <EmptyState
        icon={TicketX}
        title={invite.status === "expired" ? "This invite has expired" : "We couldn't find that invite"}
        description={
          invite.status === "expired"
            ? "Ask the trip owner for a new code"
            : "Check the code for typos. Codes are 8 letters and numbers"
        }
        action={
          <Link href="/dashboard" className={buttonVariants({ variant: "outline" })}>
            Back to my trips
          </Link>
        }
      />
    );
  }

  const { trip } = invite;
  return (
    <div className="animate-enter overflow-hidden rounded-3xl border bg-card shadow-[0_16px_40px_-24px_rgb(15_38_33/0.3)]">
      <TripCover tripId={trip.id} destination={trip.destination} priority sizes="448px" className="aspect-[16/9]" />
      <div className="space-y-6 p-6">
        <div className="space-y-2">
          <p className="eyebrow flex items-center gap-2"><span aria-hidden="true" className="size-1.5 rounded-full bg-route" />{invite.invitedBy} invited you to</p>
          <h1 className="font-display text-[44px] leading-[0.95]">{trip.name}</h1>
        </div>
        <div className="space-y-2 text-sm">
          <p className="flex items-center gap-2">
            <MapPin className="size-4 text-muted-foreground" strokeWidth={1.75} /> {trip.destination}
          </p>
          <p className="flex items-center gap-2">
            <CalendarDays className="size-4 text-muted-foreground" strokeWidth={1.75} />{" "}
            {formatDateRange(trip.startDate, trip.endDate)}
          </p>
          <div className="flex items-center gap-2 pt-1">
            <PeopleStack people={trip.members} size="default" />
            <span className="text-muted-foreground">{trip.members.length} going</span>
          </div>
        </div>
        {invite.alreadyMember ? (
          <>
            <p className="rounded-lg bg-muted px-3 py-2 text-sm">You&apos;re already on this trip</p>
            <Link href={`/trips/${trip.id}`} className={buttonVariants({ className: "h-10 w-full rounded-[10px] text-[15px]" })}>
              Open trip <ArrowRight />
            </Link>
          </>
        ) : (
          <>
            <p className="rounded-lg bg-muted px-3 py-2 text-sm">
              You&apos;ll join as <span className="font-medium">{roleLabel[invite.role].toLowerCase()}</span>:{" "}
              {roleCan[invite.role]}
            </p>
            <JoinButton code={decodeURIComponent(code)} tripName={trip.name} />
          </>
        )}
      </div>
    </div>
  );
}

export default function JoinPage(props: PageProps<"/join/[code]">) {
  return (
    <div className="mx-auto max-w-md py-6">
      <Suspense fallback={<Skeleton className="h-[520px] rounded-3xl" />}>
        <Invite {...props} />
      </Suspense>
    </div>
  );
}
