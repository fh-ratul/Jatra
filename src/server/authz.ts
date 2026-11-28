import "server-only";
import type { TripRole } from "@/generated/prisma/enums";
import { db } from "@/server/db";
import { HttpError } from "@/server/http";

const rank: Record<TripRole, number> = { VIEWER: 1, EDITOR: 2, OWNER: 3 };

export function hasMinRole(role: TripRole, minRole: TripRole): boolean {
  return rank[role] >= rank[minRole];
}

const roleName: Record<TripRole, string> = { VIEWER: "a viewer", EDITOR: "an editor", OWNER: "the owner" };

/**
 * Gatekeeper for every trip route.
 * - Trip missing or caller not a member → 404 (never reveal that a private trip exists).
 * - Member below `minRole` → 403.
 * Returns the caller's membership.
 */
export async function requireTripRole(userId: string, tripId: string, minRole: TripRole) {
  const membership = await db.tripMember.findUnique({
    where: { tripId_userId: { tripId, userId } },
    select: { id: true, role: true, tripId: true, userId: true },
  });
  if (!membership) throw new HttpError(404, "NOT_FOUND", "Trip not found");
  if (!hasMinRole(membership.role, minRole)) {
    throw new HttpError(403, "FORBIDDEN", `You need to be ${roleName[minRole]} of this trip to do that`);
  }
  return membership;
}
