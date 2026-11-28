import { parseQuery, route } from "@/server/http";
import { requireUser } from "@/server/session";
import { checkQuote } from "@/server/services/prices";
import { checkQuoteSchema } from "@/server/validation/prices";

/** `?itemName=&location=&amount=` → { verdict: OVERPRICED | FAIR | GOOD_DEAL | NO_DATA, limit, stat }. */
export const GET = route(async (req) => {
  await requireUser();
  const { itemName, location, amount } = parseQuery(req, checkQuoteSchema);
  return checkQuote(itemName, location, amount);
});
