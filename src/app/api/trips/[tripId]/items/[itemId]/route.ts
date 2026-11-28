import { requireTripRole } from "@/server/authz";
import { parseBody, route } from "@/server/http";
import { requireUser } from "@/server/session";
import { deleteItem, updateItem } from "@/server/services/itinerary";
import { updateItemSchema } from "@/server/validation/itinerary";

type Ctx = RouteContext<"/api/trips/[tripId]/items/[itemId]">;

export const PATCH = route(async (req, { params }: Ctx) => {
  const { tripId, itemId } = await params;
  const user = await requireUser();
  await requireTripRole(user.id, tripId, "EDITOR");
  return updateItem(tripId, itemId, user.id, await parseBody(req, updateItemSchema));
});

export const DELETE = route(async (_req, { params }: Ctx) => {
  const { tripId, itemId } = await params;
  const user = await requireUser();
  await requireTripRole(user.id, tripId, "EDITOR");
  await deleteItem(tripId, itemId);
  return { deleted: true };
});
