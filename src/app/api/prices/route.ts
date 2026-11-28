import { NextResponse } from "next/server";
import { parseBody, parseQuery, route } from "@/server/http";
import { requireUser } from "@/server/session";
import { reportPrice, searchPrices } from "@/server/services/prices";
import { priceQuerySchema, reportPriceSchema } from "@/server/validation/prices";

export const GET = route(async (req) => {
  await requireUser();
  return searchPrices(parseQuery(req, priceQuerySchema));
});

/** Report a price. 20 reports per user per rolling 24 hours (429 after that). */
export const POST = route(async (req) => {
  const user = await requireUser();
  const result = await reportPrice(user.id, await parseBody(req, reportPriceSchema));
  return NextResponse.json({ data: result }, { status: 201 });
});
