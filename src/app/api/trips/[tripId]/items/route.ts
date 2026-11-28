import { NextResponse } from "next/server";
import { requireTripRole } from "@/server/authz";
import { parseBody, route } from "@/server/http";
import { requireUser } from "@/server/session";
import { addItem } from "@/server/services/itinerary";
import { getTripDetail } from "@/server/services/trips";
import { createItemSchema } from "@/server/validation/itinerary";

type Ctx = RouteContext<"/api/trips/[tripId]/items">;

export const GET = route(async (_req, { params }: Ctx) => {
  const { tripId } = await params;
  const user = await requireUser();
  await requireTripRole(user.id, tripId, "VIEWER");
  return (await getTripDetail(tripId, user.id)).items;
});

export const POST = route(async (req, { params }: Ctx) => {
  const { tripId } = await params;
  const user = await requireUser();
  await requireTripRole(user.id, tripId, "EDITOR");
  const item = await addItem(tripId, await parseBody(req, createItemSchema));
  return NextResponse.json({ data: item }, { status: 201 });
});
