"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { TRIP_TABS, type TripTab } from "@/lib/trip-tabs";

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
      <TabsList variant="line" className="h-11! w-full justify-start gap-2 overflow-x-auto rounded-none border-b p-0">
        <TabsTrigger value="itinerary" className="h-11 flex-none px-1 text-[15px] data-active:text-foreground">
          Itinerary
        </TabsTrigger>
        <TabsTrigger value="book" className="h-11 flex-none px-1 text-[15px] data-active:text-foreground">
          Book
        </TabsTrigger>
        <TabsTrigger value="proposals" className="h-11 flex-none px-1 text-[15px] data-active:text-foreground">
          Proposals
          {openProposals > 0 ? (
            <span className="rounded-md bg-warning px-1.5 text-xs text-warning-foreground tabular-nums">
              {openProposals}
            </span>
          ) : null}
        </TabsTrigger>
        <TabsTrigger value="expenses" className="h-11 flex-none px-1 text-[15px] data-active:text-foreground">
          Expenses
        </TabsTrigger>
        <TabsTrigger value="members" className="h-11 flex-none px-1 text-[15px] data-active:text-foreground">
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
