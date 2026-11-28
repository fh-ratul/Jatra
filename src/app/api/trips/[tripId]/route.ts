import { requireTripRole } from "@/server/authz";
import { parseBody, route } from "@/server/http";
import { requireUser } from "@/server/session";
import { deleteTrip, getTripDetail, updateTrip } from "@/server/services/trips";
import { updateTripSchema } from "@/server/validation/trips";

type Ctx = RouteContext<"/api/trips/[tripId]">;

export const GET = route(async (_req, { params }: Ctx) => {
  const { tripId } = await params;
  const user = await requireUser();
  await requireTripRole(user.id, tripId, "VIEWER");
  return getTripDetail(tripId, user.id);
});

export const PATCH = route(async (req, { params }: Ctx) => {
  const { tripId } = await params;
  const user = await requireUser();
  await requireTripRole(user.id, tripId, "OWNER");
  return updateTrip(tripId, await parseBody(req, updateTripSchema));
});

export const DELETE = route(async (_req, { params }: Ctx) => {
  const { tripId } = await params;
  const user = await requireUser();
  await requireTripRole(user.id, tripId, "OWNER");
  await deleteTrip(tripId);
  return { deleted: true };
});
