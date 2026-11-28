import { requireTripRole } from "@/server/authz";
import { route } from "@/server/http";
import { requireUser } from "@/server/session";
import { getTripDetail } from "@/server/services/trips";

export const GET = route(async (_req, { params }: RouteContext<"/api/trips/[tripId]/proposals">) => {
  const { tripId } = await params;
  const user = await requireUser();
  await requireTripRole(user.id, tripId, "VIEWER");
  return (await getTripDetail(tripId, user.id)).proposals;
});
