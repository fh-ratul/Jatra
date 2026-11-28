import "server-only";
import { randomBytes } from "node:crypto";
import type { TripRole } from "@/generated/prisma/client";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import { formatDateOnly } from "@/server/domain/dates";
import { inviteCodeFromBytes, normalizeInviteCode } from "@/server/domain/invite-code";
import { conflict, HttpError, notFound } from "@/server/http";
import { notifyUsers, tripMemberIds } from "@/server/services/notifications";
import type { CreateInviteInput } from "@/server/validation/trips";
import type { TripSummary } from "@/lib/view-types";

const roleWord: Record<TripRole, string> = { OWNER: "owner", EDITOR: "an editor", VIEWER: "a viewer" };

/** Owner changes someone's role. Making someone OWNER hands ownership over (one owner per trip). */
export async function changeMemberRole(tripId: string, ownerId: string, targetUserId: string, role: TripRole) {
  if (targetUserId === ownerId) throw conflict("Make someone else the owner to change your own role");
  return db.$transaction(async (tx) => {
    const target = await tx.tripMember.findUnique({
      where: { tripId_userId: { tripId, userId: targetUserId } },
      include: { trip: { select: { name: true } } },
    });
    if (!target) throw notFound("That person isn't on this trip");
    if (role === "OWNER") {
      await tx.tripMember.update({ where: { tripId_userId: { tripId, userId: ownerId } }, data: { role: "EDITOR" } });
    }
    await tx.tripMember.update({ where: { id: target.id }, data: { role } });
    await notifyUsers(tx, [targetUserId], {
      type: "MEMBER",
      message:
        role === "OWNER"
          ? `You're now the owner of ${target.trip.name}`
          : `You're now ${roleWord[role]} on ${target.trip.name}`,
      link: `/trips/${tripId}`,
    });
    return { userId: targetUserId, role };
  });
}

export async function removeMember(tripId: string, ownerId: string, targetUserId: string) {
  if (targetUserId === ownerId) throw conflict("Owners can't remove themselves. Delete the trip or hand it over first");
  const { count } = await db.tripMember.deleteMany({ where: { tripId, userId: targetUserId } });
  if (count === 0) throw notFound("That person isn't on this trip");
}

export async function leaveTrip(tripId: string, userId: string) {
  const membership = await db.tripMember.findUnique({ where: { tripId_userId: { tripId, userId } } });
  if (!membership) throw notFound("Trip not found");
  if (membership.role === "OWNER") throw conflict("Hand ownership to someone else before you leave");
  await db.tripMember.delete({ where: { id: membership.id } });
}

// ─── Invites ───────────────────────────────────────────────────────────────

export async function createInvite(tripId: string, userId: string, input: CreateInviteInput) {
  const expiresAt = new Date(Date.now() + input.expiresInDays * 86_400_000);
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const invite = await db.invite.create({
        data: { tripId, createdById: userId, role: input.role, expiresAt, code: inviteCodeFromBytes(randomBytes(8)) },
      });
      return { id: invite.id, code: invite.code, role: invite.role, expiresAt: invite.expiresAt.toISOString() };
    } catch (error) {
      // Code collision: try a fresh one.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") continue;
      throw error;
    }
  }
  throw new HttpError(503, "TRY_AGAIN", "Couldn't create a unique code, please try again");
}

export async function listInvites(tripId: string, now = new Date()) {
  const invites = await db.invite.findMany({
    where: { tripId, revokedAt: null, expiresAt: { gt: now } },
    orderBy: { createdAt: "desc" },
  });
  return invites.map((i) => ({ id: i.id, code: i.code, role: i.role, expiresAt: i.expiresAt.toISOString() }));
}

export async function revokeInvite(tripId: string, inviteId: string) {
  const { count } = await db.invite.updateMany({
    where: { id: inviteId, tripId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  if (count === 0) throw notFound("Invite not found");
}

export type InviteLookup =
  | { status: "valid"; trip: TripSummary; role: TripRole; invitedBy: string; alreadyMember: boolean }
  | { status: "expired" }
  | { status: "invalid" };

/** What the join page shows for a code. */
export async function lookupInvite(rawCode: string, userId: string, now = new Date()): Promise<InviteLookup> {
  const invite = await db.invite.findUnique({
    where: { code: normalizeInviteCode(rawCode) },
    include: {
      createdBy: { select: { name: true } },
      trip: {
        include: {
          members: { include: { user: { select: { id: true, name: true, email: true } } }, orderBy: { joinedAt: "asc" } },
          _count: { select: { items: true } },
        },
      },
    },
  });
  if (!invite) return { status: "invalid" };
  if (invite.revokedAt || invite.expiresAt <= now) return { status: "expired" };
  const { trip } = invite;
  const mine = trip.members.find((m) => m.userId === userId);
  return {
    status: "valid",
    role: invite.role,
    invitedBy: invite.createdBy.name,
    alreadyMember: Boolean(mine),
    trip: {
      id: trip.id,
      name: trip.name,
      destination: trip.destination,
      startDate: formatDateOnly(trip.startDate),
      endDate: formatDateOnly(trip.endDate),
      myRole: mine?.role ?? invite.role,
      members: trip.members.map((m) => m.user),
      itemCount: trip._count.items,
      openProposals: 0,
      totalSpent: 0,
    },
  };
}

/** Join with a code. 404 unknown code, 410 expired or revoked; joining twice is a no-op. */
export async function joinWithCode(rawCode: string, user: { id: string; name: string }, now = new Date()) {
  const invite = await db.invite.findUnique({
    where: { code: normalizeInviteCode(rawCode) },
    include: { trip: { select: { id: true, name: true } } },
  });
  if (!invite) throw notFound("No trip uses that code");
  if (invite.revokedAt || invite.expiresAt <= now) throw new HttpError(410, "INVITE_EXPIRED", "That invite has expired");

  return db.$transaction(async (tx) => {
    const existing = await tx.tripMember.findUnique({ where: { tripId_userId: { tripId: invite.tripId, userId: user.id } } });
    if (existing) return { tripId: invite.tripId, alreadyMember: true };
    const others = await tripMemberIds(tx, invite.tripId);
    await tx.tripMember.create({ data: { tripId: invite.tripId, userId: user.id, role: invite.role } });
    await notifyUsers(tx, others, {
      type: "MEMBER",
      message: `${user.name} joined ${invite.trip.name} as ${roleWord[invite.role]}`,
      link: `/trips/${invite.tripId}?tab=members`,
    });
    return { tripId: invite.tripId, alreadyMember: false };
  });
}
