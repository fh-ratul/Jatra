import { requireTripRole } from "@/server/authz";
import { route } from "@/server/http";
import { requireUser } from "@/server/session";
import { leaveTrip } from "@/server/services/members";

export const POST = route(async (_req, { params }: RouteContext<"/api/trips/[tripId]/leave">) => {
  const { tripId } = await params;
  const user = await requireUser();
  await requireTripRole(user.id, tripId, "VIEWER");
  await leaveTrip(tripId, user.id);
  return { left: true };
});
