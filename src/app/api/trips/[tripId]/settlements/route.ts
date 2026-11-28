import { NextResponse } from "next/server";
import { requireTripRole } from "@/server/authz";
import { parseBody, route } from "@/server/http";
import { requireUser } from "@/server/session";
import { recordSettlement } from "@/server/services/expenses";
import { getTripDetail } from "@/server/services/trips";
import { createSettlementSchema } from "@/server/validation/money";

type Ctx = RouteContext<"/api/trips/[tripId]/settlements">;

export const GET = route(async (_req, { params }: Ctx) => {
  const { tripId } = await params;
  const user = await requireUser();
  await requireTripRole(user.id, tripId, "VIEWER");
  return (await getTripDetail(tripId, user.id)).settlements;
});

// Any member may call this; the service only lets the payer, the payee or the owner record it.
export const POST = route(async (req, { params }: Ctx) => {
  const { tripId } = await params;
  const user = await requireUser();
  const membership = await requireTripRole(user.id, tripId, "VIEWER");
  const input = await parseBody(req, createSettlementSchema);
  const settlement = await recordSettlement(tripId, { ...user, isOwner: membership.role === "OWNER" }, input);
  return NextResponse.json({ data: settlement }, { status: 201 });
});
