import { requireTripRole } from "@/server/authz";
import { parseBody, route } from "@/server/http";
import { requireUser } from "@/server/session";
import { castVote } from "@/server/services/replan";
import { voteSchema } from "@/server/validation/replan";

// Owner and editors vote; viewers follow along and are not counted toward the majority.
export const PUT = route(async (req, { params }: RouteContext<"/api/trips/[tripId]/proposals/[proposalId]/vote">) => {
  const { tripId, proposalId } = await params;
  const user = await requireUser();
  await requireTripRole(user.id, tripId, "EDITOR");
  const { value } = await parseBody(req, voteSchema);
  return castVote(tripId, proposalId, user.id, value);
});
