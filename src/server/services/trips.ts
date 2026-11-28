import "server-only";
import { db } from "@/server/db";
import { formatDateOnly, parseDateOnly, tripLength } from "@/server/domain/dates";
import { computeBalances, settleUp } from "@/server/domain/settle-up";
import { notFound } from "@/server/http";
import type { CreateTripInput, UpdateTripInput } from "@/server/validation/trips";
import type { Person, ProposalView, TripDetail, TripSummary } from "@/lib/view-types";

const person = { select: { id: true, name: true, email: true } } as const;

export async function createTrip(userId: string, input: CreateTripInput) {
  return db.trip.create({
    data: {
      name: input.name,
      destination: input.destination,
      startDate: parseDateOnly(input.startDate),
      endDate: parseDateOnly(input.endDate),
      members: { create: { userId, role: "OWNER" } },
    },
    select: { id: true },
  });
}

export async function updateTrip(tripId: string, input: UpdateTripInput) {
  return db.trip.update({ where: { id: tripId }, data: input, select: { id: true } });
}

export async function deleteTrip(tripId: string) {
  await db.trip.delete({ where: { id: tripId } });
}

/** Trips the user belongs to, nearest start date first. */
export async function listTripsForUser(userId: string): Promise<TripSummary[]> {
  const memberships = await db.tripMember.findMany({
    where: { userId },
    include: {
      trip: {
        include: {
          members: { include: { user: person }, orderBy: { joinedAt: "asc" } },
          _count: { select: { items: true } },
          proposals: { where: { status: "OPEN" }, select: { id: true } },
          expenses: { select: { amount: true } },
        },
      },
    },
    orderBy: { trip: { startDate: "asc" } },
  });

  return memberships.map(({ role, trip }) => ({
    id: trip.id,
    name: trip.name,
    destination: trip.destination,
    startDate: formatDateOnly(trip.startDate),
    endDate: formatDateOnly(trip.endDate),
    myRole: role,
    members: trip.members.map((m) => m.user),
    itemCount: trip._count.items,
    openProposals: trip.proposals.length,
    totalSpent: trip.expenses.reduce((sum, e) => sum + e.amount, 0),
  }));
}

/** Everything the trip page shows, for a member (call requireTripRole first). */
export async function getTripDetail(tripId: string, userId: string, now = new Date()): Promise<TripDetail> {
  const trip = await db.trip.findUnique({
    where: { id: tripId },
    include: {
      members: { include: { user: person }, orderBy: { joinedAt: "asc" } },
      invites: { where: { revokedAt: null, expiresAt: { gt: now } }, orderBy: { createdAt: "desc" } },
      items: {
        orderBy: [{ day: "asc" }, { position: "asc" }, { startTime: "asc" }],
        include: { proposals: { where: { status: "OPEN" }, select: { id: true } } },
      },
      proposals: {
        orderBy: { createdAt: "desc" },
        include: {
          item: { select: { title: true, location: true } },
          disruption: { select: { type: true } },
          votes: { select: { userId: true, value: true } },
        },
      },
      expenses: {
        orderBy: { createdAt: "desc" },
        include: { paidBy: person, splits: { include: { user: person }, orderBy: { amount: "desc" } } },
      },
      settlements: { orderBy: { createdAt: "desc" }, include: { fromUser: person, toUser: person } },
    },
  });
  if (!trip) throw notFound("Trip not found");
  const me = trip.members.find((m) => m.userId === userId);
  if (!me) throw notFound("Trip not found");

  // People who left can still appear on old expenses, so collect everyone we have a name for.
  const people = new Map<string, Person>();
  for (const m of trip.members) people.set(m.user.id, m.user);
  for (const e of trip.expenses) {
    people.set(e.paidBy.id, e.paidBy);
    for (const s of e.splits) people.set(s.user.id, s.user);
  }
  for (const s of trip.settlements) {
    people.set(s.fromUser.id, s.fromUser);
    people.set(s.toUser.id, s.toUser);
  }
  const who = (id: string): Person => people.get(id) ?? { id, name: "Former member", email: "" };

  const voterIds = new Set(trip.members.filter((m) => m.role !== "VIEWER").map((m) => m.userId));
  const proposals: ProposalView[] = trip.proposals.map((p) => {
    const counted = p.votes.filter((v) => voterIds.has(v.userId));
    return {
      id: p.id,
      itemId: p.itemId,
      itemTitle: p.item.title,
      itemLocation: p.item.location,
      reason: p.reason,
      disruptionType: p.disruption?.type ?? null,
      fromDay: p.fromDay,
      fromTime: p.fromTime,
      suggestedDay: p.suggestedDay,
      suggestedTime: p.suggestedTime,
      status: p.status,
      approvals: counted.filter((v) => v.value === "APPROVE").length,
      rejections: counted.filter((v) => v.value === "REJECT").length,
      eligible: voterIds.size,
      myVote: p.votes.find((v) => v.userId === userId)?.value ?? null,
      createdAt: p.createdAt.toISOString(),
      resolvedAt: p.resolvedAt?.toISOString() ?? null,
    };
  });

  // Current members, plus anyone who left with money still outstanding.
  const memberIds = new Set(trip.members.map((m) => m.userId));
  const balances = computeBalances(
    [...memberIds],
    trip.expenses.map((e) => ({ paidById: e.paidById, amount: e.amount, splits: e.splits })),
    trip.settlements,
  ).filter((b) => memberIds.has(b.userId) || b.net !== 0);

  return {
    id: trip.id,
    name: trip.name,
    destination: trip.destination,
    startDate: formatDateOnly(trip.startDate),
    endDate: formatDateOnly(trip.endDate),
    myRole: me.role,
    members: trip.members.map((m) => ({ ...m.user, role: m.role, joinedAt: m.joinedAt.toISOString() })),
    invites:
      me.role === "OWNER"
        ? trip.invites.map((i) => ({ id: i.id, code: i.code, role: i.role, expiresAt: i.expiresAt.toISOString() }))
        : [],
    items: trip.items.map((i) => ({
      id: i.id,
      day: i.day,
      startTime: i.startTime,
      position: i.position,
      title: i.title,
      location: i.location,
      notes: i.notes,
      status: i.status,
      openProposalId: i.proposals[0]?.id ?? null,
    })),
    proposals,
    expenses: trip.expenses.map((e) => ({
      id: e.id,
      description: e.description,
      amount: e.amount,
      paidBy: e.paidBy,
      splitType: e.splitType,
      createdAt: e.createdAt.toISOString(),
      splits: e.splits.map((s) => ({ user: s.user, amount: s.amount })),
    })),
    balances: balances.map((b) => ({ user: who(b.userId), paid: b.paid, owed: b.owed, net: b.net })),
    transfers: settleUp(balances).map((t) => ({ from: who(t.fromUserId), to: who(t.toUserId), amount: t.amount })),
    settlements: trip.settlements.map((s) => ({
      id: s.id,
      from: s.fromUser,
      to: s.toUser,
      amount: s.amount,
      createdAt: s.createdAt.toISOString(),
    })),
  };
}

/** Basic trip facts for validation in other services. */
export async function getTripDates(tripId: string) {
  const trip = await db.trip.findUnique({ where: { id: tripId }, select: { startDate: true, endDate: true, name: true } });
  if (!trip) throw notFound("Trip not found");
  return { ...trip, dayCount: tripLength(trip.startDate, trip.endDate) };
}
