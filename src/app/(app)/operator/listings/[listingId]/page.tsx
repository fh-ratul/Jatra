import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache, Suspense } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { ScheduleForm } from "@/components/operator/schedule-form";
import { SlotList } from "@/components/operator/slot-list";
import { ListingStatusBadge } from "@/components/shared/badges";
import { EmptyState } from "@/components/shared/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  addDaysToDate,
  dhakaDate,
  formatBDT,
  formatDuration,
  formatShortDate,
  listingCopy,
  plural,
} from "@/lib/format";
import { serverApi } from "@/lib/server-api";
import type { ListingView, ProviderView, SlotView } from "@/lib/view-types";

/** Two weeks of slots per page. */
const WINDOW_DAYS = 14;

/** 404 for listings that aren't the caller's (the API decides). */
const getListing = cache((id: string) => serverApi<ListingView>(`/api/operator/listings/${encodeURIComponent(id)}`));

export async function generateMetadata({ params }: PageProps<"/operator/listings/[listingId]">): Promise<Metadata> {
  const { listingId } = await params;
  return { title: (await getListing(listingId)).title };
}

function windowStart(from: string | string[] | undefined): string {
  const today = dhakaDate();
  return typeof from === "string" && /^\d{4}-\d{2}-\d{2}$/.test(from) ? from : today;
}

function RangeNav({ listingId, from, to }: { listingId: string; from: string; to: string }) {
  const link = (start: string) => `/operator/listings/${listingId}?from=${start}`;
  const today = dhakaDate();
  const nav = buttonVariants({ variant: "ghost", size: "sm" });
  return (
    <div className="flex items-center gap-1">
      <Link href={link(addDaysToDate(from, -WINDOW_DAYS))} className={nav} aria-label="Two weeks earlier">
        <ChevronLeft /> Earlier
      </Link>
      {from !== today ? (
        <Link href={link(today)} className={nav}>
          Today
        </Link>
      ) : null}
      <Link href={link(addDaysToDate(to, 1))} className={nav} aria-label="Two weeks later">
        Later <ChevronRight />
      </Link>
    </div>
  );
}

async function ListingContent({ params, searchParams }: PageProps<"/operator/listings/[listingId]">) {
  const { listingId } = await params;
  const query = await searchParams;
  await connection(); // before reading the clock: "today" is per request
  const from = windowStart(query.from);
  const to = addDaysToDate(from, WINDOW_DAYS - 1);

  const provider = await serverApi<ProviderView | null>("/api/providers/me");
  if (!provider) redirect("/operator");
  const [listing, slots] = await Promise.all([
    getListing(listingId),
    serverApi<SlotView[]>(`/api/operator/listings/${encodeURIComponent(listingId)}/slots?from=${from}&to=${to}`),
  ]);

  const copy = listingCopy[listing.type];
  const canSell = provider.status === "APPROVED";
  const canSchedule = canSell && listing.status !== "ARCHIVED";
  const now = new Date().toISOString();

  return (
    <div className="space-y-8">
      <header className="animate-enter space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-[40px] leading-[0.95] sm:text-[52px]">{listing.title}</h1>
          <ListingStatusBadge status={listing.status} />
        </div>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] text-muted-foreground">
          {listing.fromPlace ? (
            <span className="inline-flex items-center gap-1.5">
              {listing.fromPlace} <ArrowRight className="size-3.5" aria-label="to" /> {listing.place}
            </span>
          ) : (
            <span>{listing.place}</span>
          )}
          {listing.durationMinutes ? <span>· {formatDuration(listing.durationMinutes)}</span> : null}
          <span>
            · {formatBDT(listing.price)} per {copy.unit}
          </span>
          <span>· {plural(listing.capacity, copy.capacityNoun)}</span>
        </p>
        {listing.status === "PAUSED" ? (
          <p className="max-w-xl rounded-xl bg-raised px-4 py-3 text-sm text-muted-foreground">
            Paused: travellers can&apos;t see it. Times you add now stay hidden until you resume it on the operator page
          </p>
        ) : null}
        {listing.status === "ARCHIVED" ? (
          <p className="max-w-xl rounded-xl bg-raised px-4 py-3 text-sm text-muted-foreground">
            Archived: kept for the record, nothing can change
          </p>
        ) : null}
      </header>

      <div className={canSchedule ? "grid items-start gap-6 lg:grid-cols-[22rem_1fr]" : undefined}>
        {canSchedule ? <ScheduleForm listing={listing} /> : null}

        <section aria-labelledby="slots-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="slots-heading" className="text-lg font-bold tracking-[-0.025em]">
              {formatShortDate(from)} – {formatShortDate(to)}
              <span className="ml-2 text-sm font-normal text-muted-foreground tabular-nums">
                {plural(slots.length, copy.slotNoun)}
              </span>
            </h2>
            <RangeNav listingId={listing.id} from={from} to={to} />
          </div>
          {slots.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title={`No ${copy.slotNoun[1]} in these two weeks`}
              description={canSchedule ? "Add some with the schedule form" : undefined}
            />
          ) : (
            <SlotList listing={listing} slots={slots} canSell={canSell} now={now} />
          )}
        </section>
      </div>
    </div>
  );
}

export default function OperatorListingPage(props: PageProps<"/operator/listings/[listingId]">) {
  return (
    <div className="space-y-5">
      <Link
        href="/operator"
        className="inline-flex items-center gap-1.5 rounded-md text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" strokeWidth={1.75} /> Your listings
      </Link>
      <Suspense
        fallback={
          <div className="space-y-8" aria-busy="true" aria-label="Loading listing">
            <Skeleton className="h-12 w-96 max-w-full" />
            <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
              <Skeleton className="h-[28rem] rounded-2xl" />
              <Skeleton className="h-96 rounded-2xl" />
            </div>
          </div>
        }
      >
        <ListingContent {...props} />
      </Suspense>
    </div>
  );
}
