"use client";

import { ArrowRight, Check, CloudRain, Construction, Megaphone, Truck, Vote, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { DisruptionBadge, ProposalStatusBadge } from "@/components/shared/badges";
import { formatLongDate, formatRelative, formatShortDate, formatTime, tripDayDate } from "@/lib/format";
import { previewSave } from "@/lib/preview";
import { cn } from "@/lib/utils";
import type { DisruptionType, ProposalView, VoteValue } from "@/lib/view-types";

const disruptionIcon: Record<DisruptionType, typeof CloudRain> = {
  WEATHER: CloudRain,
  TRANSPORT: Truck,
  CLOSURE: Construction,
  STRIKE: Megaphone,
};

/** Majority of OWNER + EDITORs: strictly more than half. Mirrors domain/voting.ts (Phase 4). */
function majority(eligible: number) {
  return Math.floor(eligible / 2) + 1;
}

function Slot({ tripStart, day, time, muted }: { tripStart: string; day: number; time: string; muted?: boolean }) {
  return (
    <div className={cn("rounded-lg border px-3 py-2", muted ? "bg-muted/60 text-muted-foreground" : "border-accent/30 bg-success text-success-foreground")}>
      <p className="text-xs">{formatLongDate(tripDayDate(tripStart, day))}</p>
      <p className="font-medium">
        Day {day} · {formatTime(time)}
      </p>
    </div>
  );
}

export function ProposalsView({
  tripStart,
  canVote,
  isOwner,
  initialProposals,
  now,
}: {
  tripStart: string;
  canVote: boolean;
  isOwner: boolean;
  initialProposals: ProposalView[];
  now: string;
}) {
  const [proposals, setProposals] = useState(initialProposals);
  const open = proposals.filter((p) => p.status === "OPEN");
  const history = proposals.filter((p) => p.status !== "OPEN");

  function update(id: string, change: (p: ProposalView) => ProposalView) {
    setProposals((all) => all.map((p) => (p.id === id ? change(p) : p)));
  }

  function vote(p: ProposalView, value: VoteValue) {
    update(p.id, (prev) => {
      const approvals = prev.approvals - (prev.myVote === "APPROVE" ? 1 : 0) + (value === "APPROVE" ? 1 : 0);
      const rejections = prev.rejections - (prev.myVote === "REJECT" ? 1 : 0) + (value === "REJECT" ? 1 : 0);
      const need = majority(prev.eligible);
      const status = approvals >= need ? "APPLIED" : rejections >= need ? "REJECTED" : "OPEN";
      return { ...prev, approvals, rejections, myVote: value, status, resolvedAt: status === "OPEN" ? null : now };
    });
    previewSave(value === "APPROVE" ? "You approved the new time" : "You voted to keep the original plan");
  }

  function resolve(p: ProposalView, status: "APPLIED" | "REJECTED") {
    update(p.id, (prev) => ({ ...prev, status, resolvedAt: now }));
    previewSave(status === "APPLIED" ? `Moved “${p.itemTitle}”` : "Proposal rejected");
  }

  return (
    <div className="space-y-8">
      {open.length === 0 ? (
        <EmptyState
          icon={Vote}
          title="Nothing to vote on"
          description="When a disruption hits a stop on your plan, Jatra suggests a new time here for the group to approve."
        />
      ) : (
        <div className="space-y-4">
          {open.map((p) => {
            const need = majority(p.eligible);
            const Icon = p.disruptionType ? disruptionIcon[p.disruptionType] : CloudRain;
            return (
              <article key={p.id} className="rounded-2xl border bg-card">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b px-4 py-3">
                  <div className="space-y-1">
                    <h3 className="font-medium">{p.itemTitle}</h3>
                    <p className="flex items-center gap-1.5 text-sm text-warning-foreground">
                      <Icon className="size-4" /> {p.reason}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {p.disruptionType ? <DisruptionBadge type={p.disruptionType} /> : null}
                    <ProposalStatusBadge status={p.status} />
                  </div>
                </div>

                <div className="grid gap-4 px-4 py-4 md:grid-cols-[1fr_auto] md:items-center">
                  <div className="flex flex-wrap items-center gap-3">
                    <Slot tripStart={tripStart} day={p.fromDay} time={p.fromTime} muted />
                    <ArrowRight className="size-4 text-muted-foreground" />
                    {p.suggestedDay && p.suggestedTime ? (
                      <Slot tripStart={tripStart} day={p.suggestedDay} time={p.suggestedTime} />
                    ) : (
                      <p className="rounded-lg border border-dashed px-3 py-2 text-sm text-muted-foreground">
                        No free slot before the trip ends
                      </p>
                    )}
                  </div>

                  <div className="space-y-2 md:w-60">
                    <div className="flex justify-between text-sm">
                      <span>
                        <span className="font-medium tabular-nums">{p.approvals}</span> of {need} approvals needed
                      </span>
                      {p.rejections > 0 ? (
                        <span className="text-muted-foreground tabular-nums">{p.rejections} against</span>
                      ) : null}
                    </div>
                    <div className="flex h-1.5 gap-1" aria-hidden="true">
                      {Array.from({ length: need }, (_, i) => (
                        <span key={i} className={cn("flex-1 rounded-full", i < p.approvals ? "bg-accent" : "bg-muted")} />
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {p.eligible} voters (owner + editors) · {formatRelative(p.createdAt, new Date(now))}
                    </p>
                  </div>
                </div>

                {canVote ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-muted/30 px-4 py-3">
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant={p.myVote === "APPROVE" ? "default" : "outline"}
                        aria-pressed={p.myVote === "APPROVE"}
                        disabled={!p.suggestedDay}
                        onClick={() => vote(p, "APPROVE")}
                      >
                        <Check /> Approve
                      </Button>
                      <Button
                        size="sm"
                        variant={p.myVote === "REJECT" ? "secondary" : "outline"}
                        aria-pressed={p.myVote === "REJECT"}
                        onClick={() => vote(p, "REJECT")}
                      >
                        <X /> Keep original
                      </Button>
                    </div>
                    {isOwner ? (
                      <div className="flex gap-2">
                        <Button size="sm" variant="ghost" onClick={() => resolve(p, "REJECTED")}>
                          Reject now
                        </Button>
                        <Button size="sm" variant="ghost" disabled={!p.suggestedDay} onClick={() => resolve(p, "APPLIED")}>
                          Apply now
                        </Button>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <p className="border-t px-4 py-3 text-sm text-muted-foreground">
                    Only the owner and editors vote. You&apos;ll be notified when it&apos;s decided.
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}

      {history.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-sm font-medium text-muted-foreground">Decided</h2>
          <ul className="divide-y rounded-2xl border bg-card">
            {history.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium">{p.itemTitle}</p>
                  <p className="text-muted-foreground">
                    Day {p.fromDay} {formatTime(p.fromTime)}
                    {p.suggestedDay && p.suggestedTime
                      ? ` → Day ${p.suggestedDay} ${formatTime(p.suggestedTime)}`
                      : ""}{" "}
                    · {p.reason}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {p.resolvedAt ? (
                    <span className="text-xs text-muted-foreground">{formatShortDate(p.resolvedAt)}</span>
                  ) : null}
                  <ProposalStatusBadge status={p.status} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
