import { parseBody, route } from "@/server/http";
import { requireUser } from "@/server/session";
import { joinWithCode } from "@/server/services/members";
import { joinInviteSchema } from "@/server/validation/trips";

// Not a /trips/[tripId] route: the trip is found from the code, and the caller isn't a member yet.
export const POST = route(async (req) => {
  const user = await requireUser();
  const { code } = await parseBody(req, joinInviteSchema);
  return joinWithCode(code, user);
});
