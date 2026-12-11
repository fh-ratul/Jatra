"use client";

import { Archive, ArrowRight, CalendarDays, MoreHorizontal, Package, Pause, Pencil, Play, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ListingStatusBadge } from "@/components/shared/badges";
import { EmptyState } from "@/components/shared/empty-state";
import { ListingFormDialog } from "@/components/operator/listing-form-dialog";
import { api } from "@/lib/api";
import { formatBDT, formatDhakaDateTime, formatDuration, listingCopy, plural } from "@/lib/format";
import { useAction } from "@/lib/use-action";
import type { ListingStatus, ListingView, PriceStatView, ProviderStatus, ProviderType } from "@/lib/view-types";

/** `listing` stays set while a dialog animates closed, so its title doesn't flip. */
type DialogState = { open: boolean; listing?: ListingView; key: number };

function setStatus(listing: ListingView, status: ListingStatus) {
  return api<ListingView>(`/api/operator/listings/${listing.id}/status`, { body: { status } });
}

function ListingCard({
  listing,
  canSell,
  onEdit,
  onArchive,
}: {
  listing: ListingView;
  canSell: boolean;
  onEdit: () => void;
  onArchive: () => void;
}) {
  const { run, pending } = useAction();
  const copy = listingCopy[listing.type];
  const archived = listing.status === "ARCHIVED";
  const paused = listing.status === "PAUSED";

  return (
    <article className="space-y-4 rounded-2xl border bg-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-medium">{listing.title}</h3>
            <ListingStatusBadge status={listing.status} />
          </div>
          <p className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
            {listing.fromPlace ? (
              <>
                {listing.fromPlace} <ArrowRight className="size-3.5" aria-label="to" /> {listing.place}
              </>
            ) : (
              listing.place
            )}
            {listing.durationMinutes ? <span>· {formatDuration(listing.durationMinutes)}</span> : null}
          </p>
        </div>
        {archived ? null : (
          <div className="flex shrink-0 items-center gap-1">
            <Link href={`/operator/listings/${listing.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
              <CalendarDays /> {listing.type === "STAY" ? "Nights" : "Times"}
            </Link>
            {canSell ? (
              <Button variant="outline" size="sm" onClick={onEdit}>
                <Pencil /> Edit
              </Button>
            ) : null}
            <DropdownMenu>
              <DropdownMenuTrigger
                render={<Button variant="ghost" size="icon-sm" aria-label={`More for ${listing.title}`} disabled={pending} />}
              >
                <MoreHorizontal />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                {paused ? (
                  <DropdownMenuItem
                    disabled={!canSell}
                    onClick={() => run(() => setStatus(listing, "ACTIVE"), { success: `${listing.title} is bookable again` })}
                  >
                    <Play /> Resume
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem
                    onClick={() =>
                      run(() => setStatus(listing, "PAUSED"), { success: `${listing.title} is paused and hidden from search` })
                    }
                  >
                    <Pause /> Pause
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onClick={onArchive}>
                  <Archive /> Archive
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>

      {listing.description ? <p className="text-sm text-pretty">{listing.description}</p> : null}

      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-t pt-4 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-muted-foreground">Price</dt>
          <dd className="tabular-nums">
            <span className="font-medium">{formatBDT(listing.price)}</span> per {copy.unit}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Capacity</dt>
          <dd className="tabular-nums">{plural(listing.capacity, copy.capacityNoun)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Coming up</dt>
          <dd className="tabular-nums">
            {listing.upcomingSlots > 0 ? plural(listing.upcomingSlots, copy.slotNoun) : "None scheduled"}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Next</dt>
          <dd>{listing.nextSlotAt ? formatDhakaDateTime(listing.nextSlotAt) : "—"}</dd>
        </div>
      </dl>
    </article>
  );
}

function ArchiveDialog({ open, listing, onClose }: { open: boolean; listing?: ListingView; onClose: () => void }) {
  const { run, pending } = useAction();
  return (
    <Dialog open={open} onOpenChange={(next) => (next ? null : onClose())}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Archive {listing?.title}?</DialogTitle>
          <DialogDescription>
            {"Travellers won't see it again and you can't turn it back on. Past bookings keep it. To stop it for a while, pause it instead"}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Keep it
          </Button>
          <Button
            variant="destructive"
            disabled={pending}
            onClick={async () => {
              if (!listing) return;
              const done = await run(() => setStatus(listing, "ARCHIVED"), { success: `${listing.title} archived` });
              if (done) onClose();
            }}
          >
            {pending ? "Archiving…" : "Archive"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** The operator's listings with add, edit, pause, resume and archive. Adding and editing need approval. */
export function ListingsSection({
  type,
  providerStatus,
  listings,
  prices,
}: {
  type: ProviderType;
  providerStatus: ProviderStatus;
  listings: ListingView[];
  /** Fair-price stats in this operator's category, for the price hint in the form. */
  prices: PriceStatView[];
}) {
  const [form, setForm] = useState<DialogState>({ open: false, key: 0 });
  const [archive, setArchive] = useState<DialogState>({ open: false, key: 0 });
  // A new key per opening gives the add form empty fields every time.
  const openForm = (listing?: ListingView) => setForm((f) => ({ open: true, listing, key: f.key + 1 }));
  const closeForm = () => setForm((f) => ({ ...f, open: false }));
  const canSell = providerStatus === "APPROVED";
  const current = listings.filter((l) => l.status !== "ARCHIVED");
  const archived = listings.filter((l) => l.status === "ARCHIVED");

  return (
    <section aria-labelledby="listings-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 id="listings-heading" className="flex items-baseline gap-2 font-medium">
            Listings
            <span className="text-sm font-normal text-muted-foreground tabular-nums">{current.length}</span>
          </h2>
          <p className="text-sm text-muted-foreground">What groups can book from you</p>
        </div>
        {canSell ? (
          <Button size="sm" onClick={() => openForm()}>
            <Plus /> Add listing
          </Button>
        ) : null}
      </div>

      {!canSell && current.length > 0 ? (
        <p className="rounded-xl bg-raised px-4 py-3 text-sm text-muted-foreground">
          You can pause or archive listings now. Adding, editing and resuming come back once an admin approves your
          business
        </p>
      ) : null}

      {current.length === 0 ? (
        <EmptyState
          icon={Package}
          title={canSell ? "No listings yet" : "Listings open after approval"}
          description={
            canSell
              ? `Add your first one: a ${type === "TRANSPORT" ? "bus route" : type === "STAY" ? "room type" : "trip or tour"} with its price and capacity`
              : "Once an admin approves your business, you can add what you sell here"
          }
          action={
            canSell ? (
              <Button size="sm" onClick={() => openForm()}>
                <Plus /> Add listing
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          {current.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              canSell={canSell}
              onEdit={() => openForm(listing)}
              onArchive={() => setArchive((a) => ({ open: true, listing, key: a.key + 1 }))}
            />
          ))}
        </div>
      )}

      {archived.length > 0 ? (
        <details className="group rounded-2xl border border-dashed px-5 py-3">
          <summary className="cursor-pointer text-sm text-muted-foreground">Archived ({archived.length})</summary>
          <ul className="mt-3 space-y-1 text-sm">
            {archived.map((l) => (
              <li key={l.id} className="text-muted-foreground">
                <Link href={`/operator/listings/${l.id}`} className="underline-offset-4 hover:text-foreground hover:underline">
                  {l.title}
                </Link>{" "}
                · {formatBDT(l.price)} per {listingCopy[l.type].unit}
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      <ListingFormDialog
        key={form.key}
        open={form.open}
        onOpenChange={(open) => (open ? null : closeForm())}
        type={type}
        listing={form.listing}
        prices={prices}
      />
      <ArchiveDialog
        open={archive.open}
        listing={archive.listing}
        onClose={() => setArchive((a) => ({ ...a, open: false }))}
      />
    </section>
  );
}
