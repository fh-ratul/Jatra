import { requireTripRole } from "@/server/authz";
import { route } from "@/server/http";
import { requireUser } from "@/server/session";
import { getTripDetail } from "@/server/services/trips";

export const GET = route(async (_req, { params }: RouteContext<"/api/trips/[tripId]/balances">) => {
  const { tripId } = await params;
  const user = await requireUser();
  await requireTripRole(user.id, tripId, "VIEWER");
  const { balances, transfers } = await getTripDetail(tripId, user.id);
  return { balances, transfers };
});
