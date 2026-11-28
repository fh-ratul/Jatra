import { NextResponse } from "next/server";
import { requireTripRole } from "@/server/authz";
import { parseBody, route } from "@/server/http";
import { requireUser } from "@/server/session";
import { addExpense } from "@/server/services/expenses";
import { getTripDetail } from "@/server/services/trips";
import { createExpenseSchema } from "@/server/validation/money";

type Ctx = RouteContext<"/api/trips/[tripId]/expenses">;

export const GET = route(async (_req, { params }: Ctx) => {
  const { tripId } = await params;
  const user = await requireUser();
  await requireTripRole(user.id, tripId, "VIEWER");
  return (await getTripDetail(tripId, user.id)).expenses;
});

export const POST = route(async (req, { params }: Ctx) => {
  const { tripId } = await params;
  const user = await requireUser();
  await requireTripRole(user.id, tripId, "EDITOR");
  const expense = await addExpense(tripId, user, await parseBody(req, createExpenseSchema));
  return NextResponse.json({ data: expense }, { status: 201 });
});
