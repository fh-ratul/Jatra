import { NextResponse } from "next/server";
import { parseBody, route } from "@/server/http";
import { requireUser } from "@/server/session";
import { createTrip, listTripsForUser } from "@/server/services/trips";
import { createTripSchema } from "@/server/validation/trips";

export const GET = route(async () => {
  const user = await requireUser();
  return listTripsForUser(user.id);
});

export const POST = route(async (req) => {
  const user = await requireUser();
  const input = await parseBody(req, createTripSchema);
  return NextResponse.json({ data: await createTrip(user.id, input) }, { status: 201 });
});
