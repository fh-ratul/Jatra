"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { TRIP_TABS, type TripTab } from "@/lib/trip-tabs";

/* Line tabs with the route-orange bar under the active one, kept inside the row so it never scrolls. */
const trigger =
  "h-12 flex-none px-1 text-[15px] font-semibold data-active:text-foreground after:rounded-full after:bg-route group-data-horizontal/tabs:after:bottom-0 group-data-horizontal/tabs:after:h-[3px]";

export function TripTabs({
  initialTab,
  openProposals,
  panels,
}: {
  initialTab: TripTab;
  openProposals: number;
  panels: Record<TripTab, ReactNode>;
}) {
  const [tab, setTab] = useState<TripTab>(initialTab);

  function onChange(value: unknown) {
    const next = TRIP_TABS.find((t) => t === value);
    if (!next) return;
    setTab(next);
    // Keep the tab in the URL (shareable, survives refresh) without a server round trip.
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    window.history.replaceState(null, "", url);
  }

  return (
    <Tabs value={tab} onValueChange={onChange} className="gap-8">
      <TabsList variant="line" className="h-12! w-full justify-start gap-5 overflow-x-auto rounded-none border-b p-0 [scrollbar-width:none]">
        <TabsTrigger value="itinerary" className={trigger}>
          Itinerary
        </TabsTrigger>
        <TabsTrigger value="book" className={trigger}>
          Book
        </TabsTrigger>
        <TabsTrigger value="proposals" className={trigger}>
          Proposals
          {openProposals > 0 ? (
            <span className="rounded-full bg-warning px-1.5 text-xs text-warning-foreground tabular-nums">
              {openProposals}
            </span>
          ) : null}
        </TabsTrigger>
        <TabsTrigger value="expenses" className={trigger}>
          Expenses
        </TabsTrigger>
        <TabsTrigger value="members" className={trigger}>
          Members
        </TabsTrigger>
      </TabsList>
      {TRIP_TABS.map((t) => (
        <TabsContent key={t} value={t} className="animate-enter">
          {panels[t]}
        </TabsContent>
      ))}
    </Tabs>
  );
}
