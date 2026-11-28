import { requireTripRole } from "@/server/authz";
import { parseBody, route } from "@/server/http";
import { requireUser } from "@/server/session";
import { changeMemberRole, removeMember } from "@/server/services/members";
import { changeRoleSchema } from "@/server/validation/trips";

type Ctx = RouteContext<"/api/trips/[tripId]/members/[userId]">;

export const PATCH = route(async (req, { params }: Ctx) => {
  const { tripId, userId } = await params;
  const user = await requireUser();
  await requireTripRole(user.id, tripId, "OWNER");
  const { role } = await parseBody(req, changeRoleSchema);
  return changeMemberRole(tripId, user.id, userId, role);
});

export const DELETE = route(async (_req, { params }: Ctx) => {
  const { tripId, userId } = await params;
  const user = await requireUser();
  await requireTripRole(user.id, tripId, "OWNER");
  await removeMember(tripId, user.id, userId);
  return { removed: true };
});
