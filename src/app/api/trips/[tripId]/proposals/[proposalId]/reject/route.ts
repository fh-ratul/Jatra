import { requireTripRole } from "@/server/authz";
import { route } from "@/server/http";
import { requireUser } from "@/server/session";
import { resolveProposal } from "@/server/services/replan";

export const POST = route(async (_req, { params }: RouteContext<"/api/trips/[tripId]/proposals/[proposalId]/reject">) => {
  const { tripId, proposalId } = await params;
  const user = await requireUser();
  await requireTripRole(user.id, tripId, "OWNER");
  return resolveProposal(tripId, proposalId, user.id, "REJECTED");
});
