import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense, ViewTransition } from "react";
import { Bell, MapPinPlus, UserPlus, Vote } from "lucide-react";
import { AdminHome } from "@/components/admin/admin-home";
import { PlaceIdeas } from "@/components/dashboard/place-ideas";
import { WaitingOnYou, type Nudge } from "@/components/dashboard/waiting-on-you";
import { CreateTripDialog } from "@/components/trips/create-trip-dialog";
import { JoinTripDialog } from "@/components/trips/join-trip-dialog";
import { TripCard, UpNextCard } from "@/components/trips/trip-card";
import { Skeleton } from "@/components/ui/skeleton";
import { dhakaHour, firstName, greeting, phaseLabel, tripPhase } from "@/lib/domain/trip-timing";
import { dhakaDate, formatLongDate } from "@/lib/format";
import { atLeast } from "@/lib/roles";
import { getMe, serverApi } from "@/lib/server-api";
import type { AdminOverview, AdminProviderView, DisruptionView, MeView, TripSummary } from "@/lib/view-types";

export const metadata: Metadata = { title: "Trips" };

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

/** One line under the greeting: where the next trip stands and what's open. */
function headline(next: TripSummary | undefined, today: string, votes: number) {
  const parts: string[] = [];
  if (!next) parts.push("No trip on the calendar yet. Pick a place below and get the group together");
  else {
    const phase = tripPhase(next, today);
    if (phase.kind === "now") parts.push(`You're on day ${phase.day} of ${next.name}`);
    else if (phase.kind === "upcoming") parts.push(`${next.name} ${phaseLabel(phase).toLowerCase()}`);
    else parts.push(`Your last trip was ${next.name}. Time for the next one?`);
  }
  if (votes > 0) parts.push(`${plural(votes, "vote is", "votes are")} open`);
  return parts.join(". ");
}

/** What the group needs from this person next, most pressing first, at most four. */
function nudgesFor(active: TripSummary[], me: MeView): Nudge[] {
  const nudges: Nudge[] = [];
  for (const trip of active) {
    if (trip.openProposals > 0 && atLeast(trip.myRole, "EDITOR")) {
      nudges.push({
        key: `vote-${trip.id}`,
        icon: Vote,
        tone: "amber",
        title: plural(trip.openProposals, "new time to vote on", "new times to vote on"),
        detail: trip.name,
        href: `/trips/${trip.id}?tab=proposals`,
      });
    }
  }
  const unread = me.notifications.items.find((n) => !n.read);
  if (me.notifications.unreadCount > 0) {
    nudges.push({
      key: "unread",
      icon: Bell,
      title: plural(me.notifications.unreadCount, "unread update", "unread updates"),
      detail: unread?.message ?? "From your trips",
      href: "/notifications",
    });
  }
  for (const trip of active) {
    if (trip.myRole === "OWNER" && trip.members.length === 1) {
      nudges.push({ key: `invite-${trip.id}`, icon: UserPlus, title: "Invite your group", detail: trip.name, href: `/trips/${trip.id}?tab=members` });
    }
    if (trip.itemCount === 0 && atLeast(trip.myRole, "EDITOR")) {
      nudges.push({ key: `stop-${trip.id}`, icon: MapPinPlus, title: "Add the first stop", detail: trip.name, href: `/trips/${trip.id}` });
    }
  }
  return nudges.slice(0, 4);
}

async function Dashboard() {
  await connection();
  const today = dhakaDate();
  const [me, all] = await Promise.all([getMe(), serverApi<TripSummary[]>("/api/trips")]);
  if (me.user.role === "ADMIN") {
    const [overview, pending, disruptions] = await Promise.all([
      serverApi<AdminOverview>("/api/admin/overview"),
      serverApi<AdminProviderView[]>("/api/admin/providers?status=PENDING"),
      serverApi<DisruptionView[]>("/api/disruptions"),
    ]);
    return (
      <AdminHome
        name={me.user.name}
        hour={dhakaHour()}
        today={today}
        now={new Date().toISOString()}
        overview={overview}
        pending={pending}
        disruptions={disruptions}
        trips={all}
      />
    );
  }
  // Ongoing and upcoming trips, nearest first; past trips newest first.
  const active = all.filter((t) => t.endDate.slice(0, 10) >= today);
  const past = all.filter((t) => t.endDate.slice(0, 10) < today).reverse();
  const next = active[0] ?? past[0];
  const votes = active.reduce((sum, t) => sum + t.openProposals, 0);
  const later = active.slice(next === active[0] ? 1 : 0);
  const memories = past.filter((t) => t !== next);

  return (
    <div className="space-y-14">
      <header className="animate-enter flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <p className="eyebrow flex items-center gap-2">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-route" />
            {formatLongDate(today).replace(",", "")} · Dhaka
          </p>
          <h1 className="font-display text-[44px] leading-[0.95] sm:text-[64px]">
            {greeting(dhakaHour())}, {firstName(me.user.name)}
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-muted-foreground">{headline(next, today, votes)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <JoinTripDialog />
          <CreateTripDialog />
        </div>
      </header>

      {next ? <UpNextCard trip={next} today={today} /> : null}

      <WaitingOnYou nudges={nudgesFor(active, me)} />

      {later.length > 0 ? (
        <section aria-labelledby="later-heading" className="space-y-5">
          <h2 id="later-heading" className="eyebrow">
            Also coming up
          </h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {later.map((trip, i) => (
              <TripCard key={trip.id} trip={trip} today={today} index={i + 1} />
            ))}
          </div>
        </section>
      ) : null}

      <PlaceIdeas />

      {memories.length > 0 ? (
        <section aria-labelledby="memories-heading" className="space-y-5">
          <h2 id="memories-heading" className="eyebrow">
            Memories
          </h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {memories.map((trip, i) => (
              <TripCard key={trip.id} trip={trip} today={today} index={i + 1} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-14" aria-busy="true" aria-label="Loading your trips">
      <div className="space-y-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-14 w-full max-w-md" />
        <Skeleton className="h-5 w-full max-w-sm" />
      </div>
      <Skeleton className="h-[380px] rounded-[28px]" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-20 rounded-2xl" />
        <Skeleton className="h-20 rounded-2xl" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <ViewTransition exit="skeleton-out" default="none">
          <DashboardSkeleton />
        </ViewTransition>
      }
    >
      <ViewTransition enter="content-in" default="none">
        <Dashboard />
      </ViewTransition>
    </Suspense>
  );
}
