import { z } from "zod";
import { taka } from "./common";

export const priceCategory = z.enum(["TRANSPORT", "FOOD", "LODGING", "ACTIVITY", "OTHER"]);

export const reportPriceSchema = z.object({
  category: priceCategory,
  itemName: z.string().trim().min(2, "Name the item").max(80),
  location: z.string().trim().min(2, "Where was it?").max(80),
  amount: taka(1_000_000),
});
export type ReportPriceInput = z.infer<typeof reportPriceSchema>;

export const priceQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  category: priceCategory.optional(),
});

export const checkQuoteSchema = z.object({
  itemName: z.string().trim().min(2).max(80),
  location: z.string().trim().min(2).max(80),
  amount: taka(1_000_000),
});
