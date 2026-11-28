import { requireTripRole } from "@/server/authz";
import { route } from "@/server/http";
import { requireUser } from "@/server/session";
import { revokeInvite } from "@/server/services/members";

export const DELETE = route(async (_req, { params }: RouteContext<"/api/trips/[tripId]/invites/[inviteId]">) => {
  const { tripId, inviteId } = await params;
  const user = await requireUser();
  await requireTripRole(user.id, tripId, "OWNER");
  await revokeInvite(tripId, inviteId);
  return { revoked: true };
});
