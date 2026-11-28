import { NextResponse } from "next/server";
import { parseBody, route } from "@/server/http";
import { requireAdmin, requireUser } from "@/server/session";
import { listDisruptions, postDisruption } from "@/server/services/replan";
import { createDisruptionSchema } from "@/server/validation/replan";

export const GET = route(async () => {
  await requireUser();
  return listDisruptions();
});

/** Admin only: records the disruption and re-plans every trip it touches. */
export const POST = route(async (req) => {
  const admin = await requireAdmin();
  const result = await postDisruption(admin.id, await parseBody(req, createDisruptionSchema));
  return NextResponse.json({ data: result }, { status: 201 });
});
