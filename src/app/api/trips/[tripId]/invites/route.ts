import { NextResponse } from "next/server";
import { requireTripRole } from "@/server/authz";
import { parseBody, route } from "@/server/http";
import { requireUser } from "@/server/session";
import { createInvite, listInvites } from "@/server/services/members";
import { createInviteSchema } from "@/server/validation/trips";

type Ctx = RouteContext<"/api/trips/[tripId]/invites">;

export const GET = route(async (_req, { params }: Ctx) => {
  const { tripId } = await params;
  const user = await requireUser();
  await requireTripRole(user.id, tripId, "OWNER");
  return listInvites(tripId);
});

export const POST = route(async (req, { params }: Ctx) => {
  const { tripId } = await params;
  const user = await requireUser();
  await requireTripRole(user.id, tripId, "OWNER");
  const invite = await createInvite(tripId, user.id, await parseBody(req, createInviteSchema));
  return NextResponse.json({ data: invite }, { status: 201 });
});
