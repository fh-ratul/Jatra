import { requireTripRole } from "@/server/authz";
import { route } from "@/server/http";
import { requireUser } from "@/server/session";
import { deleteExpense } from "@/server/services/expenses";

export const DELETE = route(async (_req, { params }: RouteContext<"/api/trips/[tripId]/expenses/[expenseId]">) => {
  const { tripId, expenseId } = await params;
  const user = await requireUser();
  await requireTripRole(user.id, tripId, "EDITOR");
  await deleteExpense(tripId, expenseId);
  return { deleted: true };
});
