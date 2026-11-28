import "server-only";
import type { DisruptionType, Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import { formatDateOnly, parseDateOnly, tripLength } from "@/server/domain/dates";
import { blockedTripDays, matchesDisruption } from "@/server/domain/disruption";
import { findNextFreeSlot, slotKey } from "@/server/domain/free-slot";
import { evaluateVotes } from "@/server/domain/voting";
import { conflict, notFound } from "@/server/http";
import { notifyUsers, tripMemberIds } from "@/server/services/notifications";
import type { CreateDisruptionInput } from "@/server/validation/replan";
import type { DisruptionView } from "@/lib/view-types";

type Tx = Prisma.TransactionClient;

const typeWord: Record<DisruptionType, string> = {
  WEATHER: "Bad weather",
  TRANSPORT: "Transport trouble",
  CLOSURE: "A closure",
  STRIKE: "A strike",
};

const shortDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** Stops occupy whole-hour slots, so 08:40 holds the 08:00 slot. */
const hourSlot = (time: string) => `${time.slice(0, 2)}:00`;

function formatTimeLabel(day: number, time: string) {
  const [h, m] = time.split(":").map(Number);
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `Day ${day}, ${hour}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

/**
 * Admin posts a disruption → every matching stop in an overlapping trip is marked AFFECTED and
 * gets an OPEN proposal for the next free slot; all members of those trips are notified.
 * Runs in one transaction so a failure leaves nothing half-applied.
 */
export async function postDisruption(adminId: string, input: CreateDisruptionInput) {
  const startDate = parseDateOnly(input.startDate);
  const endDate = parseDateOnly(input.endDate);

  return db.$transaction(
    async (tx) => {
      const disruption = await tx.disruption.create({
        data: { ...input, startDate, endDate, createdById: adminId },
      });

      const trips = await tx.trip.findMany({
        where: { startDate: { lte: endDate }, endDate: { gte: startDate } },
        include: {
          items: { where: { status: { not: "CANCELLED" } }, orderBy: [{ day: "asc" }, { startTime: "asc" }] },
          proposals: { where: { status: "OPEN" }, select: { itemId: true, suggestedDay: true, suggestedTime: true } },
        },
      });

      let affectedItems = 0;
      const affectedTripIds: string[] = [];
      const reason = input.note ?? `${typeWord[input.type]} in ${input.location}`;

      for (const trip of trips) {
        const dayCount = tripLength(trip.startDate, trip.endDate);
        const blocked = blockedTripDays(trip.startDate, dayCount, { startDate, endDate });
        const hasOpen = new Set(trip.proposals.map((p) => p.itemId));
        const occupied = new Set(trip.items.map((i) => slotKey(i.day, hourSlot(i.startTime))));
        for (const p of trip.proposals) if (p.suggestedDay && p.suggestedTime) occupied.add(slotKey(p.suggestedDay, p.suggestedTime));

        const hits = trip.items.filter((item) => !hasOpen.has(item.id) && matchesDisruption(item, trip.startDate, { location: input.location, startDate, endDate }));
        if (hits.length === 0) continue;

        for (const item of hits) {
          const slot = findNextFreeSlot({ fromDay: item.day, fromTime: item.startTime, dayCount, occupied, blockedDays: blocked });
          if (slot) occupied.add(slotKey(slot.day, slot.time)); // reserve it for this batch
          await tx.itineraryItem.update({ where: { id: item.id }, data: { status: "AFFECTED" } });
          await tx.changeProposal.create({
            data: {
              tripId: trip.id,
              itemId: item.id,
              disruptionId: disruption.id,
              reason,
              fromDay: item.day,
              fromTime: item.startTime,
              suggestedDay: slot?.day ?? null,
              suggestedTime: slot?.time ?? null,
            },
          });
        }

        affectedItems += hits.length;
        affectedTripIds.push(trip.id);
        const when = input.startDate === input.endDate ? shortDate.format(startDate) : `${shortDate.format(startDate)}–${shortDate.format(endDate)}`;
        await notifyUsers(tx, await tripMemberIds(tx, trip.id), {
          type: "DISRUPTION",
          message: `${typeWord[input.type]} in ${input.location} (${when}): ${hits.length} ${hits.length === 1 ? "stop" : "stops"} in ${trip.name} need a new time`,
          link: `/trips/${trip.id}?tab=proposals`,
        });
      }

      return { id: disruption.id, affectedItems, affectedTrips: affectedTripIds.length };
    },
    { timeout: 20_000 },
  );
}

export async function listDisruptions(): Promise<DisruptionView[]> {
  const rows = await db.disruption.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { proposals: { select: { tripId: true } } },
  });
  return rows.map((d) => ({
    id: d.id,
    location: d.location,
    startDate: formatDateOnly(d.startDate),
    endDate: formatDateOnly(d.endDate),
    type: d.type,
    severity: d.severity,
    note: d.note,
    createdAt: d.createdAt.toISOString(),
    affectedItems: d.proposals.length,
    affectedTrips: new Set(d.proposals.map((p) => p.tripId)).size,
  }));
}

// ─── Proposals and voting ──────────────────────────────────────────────────

async function loadOpenProposal(tx: Tx, tripId: string, proposalId: string) {
  const proposal = await tx.changeProposal.findFirst({
    where: { id: proposalId, tripId },
    include: { item: { select: { title: true } }, trip: { select: { name: true } } },
  });
  if (!proposal) throw notFound("Proposal not found");
  if (proposal.status !== "OPEN") throw conflict("This proposal has already been decided");
  return proposal;
}

type LoadedProposal = Awaited<ReturnType<typeof loadOpenProposal>>;

async function applyProposal(tx: Tx, proposal: LoadedProposal, resolvedById: string | null) {
  if (proposal.suggestedDay === null || proposal.suggestedTime === null) throw conflict("There's no free slot to move this stop to");
  const last = await tx.itineraryItem.findFirst({
    where: { tripId: proposal.tripId, day: proposal.suggestedDay },
    orderBy: { position: "desc" },
    select: { position: true },
  });
  await tx.itineraryItem.update({
    where: { id: proposal.itemId },
    data: {
      day: proposal.suggestedDay,
      startTime: proposal.suggestedTime,
      status: "PLANNED",
      position: (last?.position ?? -1) + 1,
    },
  });
  await tx.changeProposal.update({
    where: { id: proposal.id },
    data: { status: "APPLIED", resolvedAt: new Date(), resolvedById },
  });
  await notifyUsers(tx, await tripMemberIds(tx, proposal.tripId), {
    type: "PROPOSAL",
    message: `“${proposal.item.title}” moved to ${formatTimeLabel(proposal.suggestedDay, proposal.suggestedTime)}`,
    link: `/trips/${proposal.tripId}?tab=itinerary`,
  });
}

async function rejectProposal(tx: Tx, proposal: LoadedProposal, resolvedById: string | null) {
  await tx.changeProposal.update({
    where: { id: proposal.id },
    data: { status: "REJECTED", resolvedAt: new Date(), resolvedById },
  });
  await notifyUsers(tx, await tripMemberIds(tx, proposal.tripId), {
    type: "PROPOSAL",
    message: `The group kept “${proposal.item.title}” as planned. It's still marked affected`,
    link: `/trips/${proposal.tripId}?tab=itinerary`,
  });
}

/**
 * Owner or editor votes (or changes their vote). A strict majority of owner + editors decides:
 * approvals apply the move, rejections close it.
 */
export async function castVote(tripId: string, proposalId: string, userId: string, value: "APPROVE" | "REJECT") {
  return db.$transaction(async (tx) => {
    const proposal = await loadOpenProposal(tx, tripId, proposalId);
    if (value === "APPROVE" && proposal.suggestedDay === null) throw conflict("There's no free slot to approve");

    await tx.vote.upsert({
      where: { proposalId_userId: { proposalId, userId } },
      create: { proposalId, userId, value },
      update: { value },
    });

    const voters = await tx.tripMember.findMany({ where: { tripId, role: { in: ["OWNER", "EDITOR"] } }, select: { userId: true } });
    const voterIds = new Set(voters.map((v) => v.userId));
    const votes = (await tx.vote.findMany({ where: { proposalId } })).filter((v) => voterIds.has(v.userId));
    const outcome = evaluateVotes({
      approvals: votes.filter((v) => v.value === "APPROVE").length,
      rejections: votes.filter((v) => v.value === "REJECT").length,
      eligible: voterIds.size,
      canApply: proposal.suggestedDay !== null,
    });

    if (outcome === "APPLIED") await applyProposal(tx, proposal, null);
    if (outcome === "REJECTED") await rejectProposal(tx, proposal, null);
    return { status: outcome };
  });
}

/** Owner decides without waiting for votes. */
export async function resolveProposal(tripId: string, proposalId: string, ownerId: string, decision: "APPLIED" | "REJECTED") {
  return db.$transaction(async (tx) => {
    const proposal = await loadOpenProposal(tx, tripId, proposalId);
    if (decision === "APPLIED") await applyProposal(tx, proposal, ownerId);
    else await rejectProposal(tx, proposal, ownerId);
    return { status: decision };
  });
}
