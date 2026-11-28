import { requireTripRole } from "@/server/authz";
import { parseBody, route } from "@/server/http";
import { requireUser } from "@/server/session";
import { reorderDay } from "@/server/services/itinerary";
import { reorderSchema } from "@/server/validation/itinerary";

export const POST = route(async (req, { params }: RouteContext<"/api/trips/[tripId]/items/reorder">) => {
  const { tripId } = await params;
  const user = await requireUser();
  await requireTripRole(user.id, tripId, "EDITOR");
  const { day, itemIds } = await parseBody(req, reorderSchema);
  await reorderDay(tripId, day, itemIds);
  return { reordered: true };
});
