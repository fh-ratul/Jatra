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
    <Tabs value={tab} onValueChange={onChange} className="gap-6">
      <TabsList variant="line" className="w-full justify-start overflow-x-auto border-b">
        <TabsTrigger value="itinerary" className="flex-none px-3">
          Itinerary
        </TabsTrigger>
        <TabsTrigger value="proposals" className="flex-none px-3">
          Proposals
          {openProposals > 0 ? (
            <span className="rounded-full bg-warning px-1.5 text-xs text-warning-foreground tabular-nums">
              {openProposals}
            </span>
          ) : null}
        </TabsTrigger>
        <TabsTrigger value="expenses" className="flex-none px-3">
          Expenses
        </TabsTrigger>
        <TabsTrigger value="members" className="flex-none px-3">
          Members
        </TabsTrigger>
      </TabsList>
      {TRIP_TABS.map((t) => (
        <TabsContent key={t} value={t}>
          {panels[t]}
        </TabsContent>
      ))}
    </Tabs>
  );
}
