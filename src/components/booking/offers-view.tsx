"use client";

import { AlertTriangle, Search, SearchX } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { ToneBadge } from "@/components/shared/badges";
import { BookDialog } from "@/components/booking/book-dialog";
import { BookingsList } from "@/components/booking/bookings-list";
import { api, errorMessage } from "@/lib/api";
import { offerPriceHint } from "@/lib/domain/offer-price";
import { formatBDT, formatDuration, formatLongDate, formatTime, listingCopy, plural, tripDayDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { BookingView, OfferView, Person, PriceStatView, ProviderType } from "@/lib/view-types";

type TypeFilter = "ALL" | ProviderType;

const typeFilters: { value: TypeFilter; label: string }[] = [
  { value: "ALL", label: "Everything" },
  { value: "TRANSPORT", label: "Transport" },
  { value: "STAY", label: "Stays" },
  { value: "ACTIVITY", label: "Activities" },
];

const verdictBadge = {
  GOOD_DEAL: { t: "green", label: "Below typical" },
  FAIR: { t: "neutral", label: "Typical price" },
  OVERPRICED: { t: "red", label: "Above typical" },
} as const;

type Result = { key: string; offers: OfferView[] } | { key: string; error: string };

function chipClass(active: boolean) {
  return cn(
    "pressable h-8 rounded-full border px-3 text-sm transition-colors",
    active ? "border-ink bg-ink text-ink-foreground" : "bg-card text-muted-foreground hover:text-foreground",
  );
}

/** Who can book and for whom; null for viewers, who only browse. */
type Booker = { meId: string; members: Person[] };

/**
 * What the group booked, then what operators on Jatra sell at or from a place on the trip's days.
 * Any member can search; editors and the owner can book. The API keeps offers to open, future
 * slots with a seat left from approved operators.
 */
export function OffersView({
  tripId,
  tripStart,
  places,
  prices,
  meId,
  bookings,
  booker,
}: {
  tripId: string;
  tripStart: string;
  places: string[];
  prices: PriceStatView[];
  meId: string;
  bookings: BookingView[];
  booker: Booker | null;
}) {
  const [place, setPlace] = useState(places[0] ?? "");
  const [type, setType] = useState<TypeFilter>("ALL");
  const [draft, setDraft] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  // Bumped after booking or cancelling, so seat counts come back fresh.
  const [version, setVersion] = useState(0);
  const refetch = () => setVersion((v) => v + 1);

  const query = new URLSearchParams({ place, ...(type === "ALL" ? {} : { type }) }).toString();
  const key = `${query}#${version}`;
  const loading = result?.key !== key;

  useEffect(() => {
    if (place.trim().length < 2) return;
    let current = true;
    api<OfferView[]>(`/api/trips/${encodeURIComponent(tripId)}/offers?${query}`).then(
      (offers) => current && setResult({ key, offers }),
      (error: unknown) => current && setResult({ key, error: errorMessage(error) }),
    );
    return () => {
      current = false;
    };
  }, [tripId, place, query, key]);

  function searchOther(event: React.FormEvent) {
    event.preventDefault();
    const next = draft.trim().replace(/\s+/g, " ");
    if (next.length >= 2) setPlace(next);
  }

  return (
    <div className="space-y-10">
      <BookingsList tripId={tripId} meId={meId} bookings={bookings} onChanged={refetch} />
      <div className="space-y-6">
      <div className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-bold tracking-[-0.025em]">Find transport, stays and activities</h2>
          <p className="text-sm text-muted-foreground">
            What operators on Jatra sell for your trip&apos;s dates, in Bangladesh time
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Place">
          {places.map((p) => (
            <button key={p} type="button" aria-pressed={p === place} className={chipClass(p === place)} onClick={() => setPlace(p)}>
              {p}
            </button>
          ))}
          {!places.includes(place) && place ? (
            <button type="button" aria-pressed className={chipClass(true)}>
              {place}
            </button>
          ) : null}
          <form onSubmit={searchOther} className="flex items-center gap-1.5">
            <Input
              aria-label="Another place"
              placeholder="Another place"
              value={draft}
              maxLength={60}
              onChange={(e) => setDraft(e.target.value)}
              className="h-8 w-40 rounded-full"
            />
            <Button type="submit" variant="ghost" size="icon-sm" aria-label="Search that place" disabled={draft.trim().length < 2}>
              <Search />
            </Button>
          </form>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Type">
          {typeFilters.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={f.value === type}
              className={chipClass(f.value === type)}
              onClick={() => setType(f.value)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div aria-live="polite" aria-busy={loading}>
        {loading ? (
          <OffersSkeleton />
        ) : result && "error" in result ? (
          <p className="flex items-center gap-2 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <AlertTriangle className="size-4 shrink-0" /> {result.error}
          </p>
        ) : result && result.offers.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title={`Nothing listed for ${place} on these dates`}
            description="Try another place on your route, or another type"
          />
        ) : result ? (
          <OfferDays
            offers={result.offers}
            tripStart={tripStart}
            prices={prices}
            book={booker ? { tripId, ...booker, onBooked: refetch } : null}
          />
        ) : null}
      </div>
      </div>
    </div>
  );
}

type BookProps = { tripId: string; meId: string; members: Person[]; onBooked: () => void };

function OffersSkeleton() {
  return (
    <div className="space-y-3" aria-label="Loading offers">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-20 w-full rounded-2xl" />
      ))}
    </div>
  );
}

function OfferDays({
  offers,
  tripStart,
  prices,
  book,
}: {
  offers: OfferView[];
  tripStart: string;
  prices: PriceStatView[];
  book: BookProps | null;
}) {
  const days = [...new Set(offers.map((o) => o.day))];
  return (
    <div className="space-y-8">
      {days.map((day) => {
        const dayOffers = offers.filter((o) => o.day === day);
        return (
          <section key={day} aria-labelledby={`offers-day-${day}`} className="space-y-3">
            <h3 id={`offers-day-${day}`} className="flex items-baseline gap-3">
              <span className="font-display text-2xl leading-none">Day {day}</span>
              <span className="text-sm text-muted-foreground">
                {formatLongDate(tripDayDate(tripStart, day))} · {plural(dayOffers.length, ["option", "options"])}
              </span>
            </h3>
            <ul className="divide-y rounded-2xl border bg-card">
              {dayOffers.map((offer) => (
                <OfferRow key={offer.slotId} offer={offer} prices={prices} book={book} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function OfferRow({ offer, prices, book }: { offer: OfferView; prices: PriceStatView[]; book: BookProps | null }) {
  const copy = listingCopy[offer.type];
  const compared = offerPriceHint(offer, prices);
  const badge = compared?.hint ? verdictBadge[compared.hint.verdict] : null;
  const fewLeft = offer.seatsLeft <= 3;

  return (
    <li className="grid gap-x-5 gap-y-2 px-5 py-4 sm:grid-cols-[5.5rem_1fr_auto] sm:items-center">
      <div className="flex items-baseline gap-2 sm:block">
        <p className="font-semibold tabular-nums">{formatTime(offer.time)}</p>
        <p className="text-xs text-muted-foreground">
          {offer.durationMinutes ? formatDuration(offer.durationMinutes) : "Check-in"}
        </p>
      </div>
      <div className="min-w-0 space-y-0.5">
        <p className="font-medium">{offer.title}</p>
        <p className="text-sm text-muted-foreground">
          {offer.operatorName} · {offer.fromPlace ? `${offer.fromPlace} → ${offer.place}` : offer.place}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:flex-col sm:items-end">
        <p className="tabular-nums">
          <span className="font-medium">{formatBDT(offer.price)}</span>
          <span className="text-sm text-muted-foreground"> / {copy.unit}</span>
        </p>
        <div className="flex items-center gap-2">
          {badge && compared ? (
            <span title={`Against ${plural(compared.stat.count, ["report", "reports"])} for ${compared.stat.itemName}`}>
              <ToneBadge t={badge.t}>
                {badge.label}
                {compared.hint?.lowConfidence ? "?" : ""}
              </ToneBadge>
            </span>
          ) : null}
          <span className={cn("text-xs tabular-nums", fewLeft ? "font-medium text-foreground" : "text-muted-foreground")}>
            {plural(offer.seatsLeft, copy.capacityNoun)} left
          </span>
        </div>
      </div>
      {book ? (
        <div className="sm:col-start-3 sm:justify-self-end">
          <BookDialog tripId={book.tripId} offer={offer} members={book.members} meId={book.meId} onBooked={book.onBooked} />
        </div>
      ) : null}
    </li>
  );
}
