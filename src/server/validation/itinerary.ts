import { z } from "zod";
import { id, time } from "./common";

const fields = {
  day: z.coerce.number().int().min(1, "Pick a day"),
  startTime: time,
  title: z.string().trim().min(1, "What is the stop?").max(120),
  location: z.string().trim().min(1, "Where is it?").max(120),
  notes: z
    .string()
    .trim()
    .max(500)
    .nullish()
    .transform((v) => (v ? v : null)),
};

export const createItemSchema = z.object(fields);
export type CreateItemInput = z.infer<typeof createItemSchema>;

export const updateItemSchema = z
  .object({ ...fields, status: z.enum(["PLANNED", "CANCELLED"]) })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Nothing to update");
export type UpdateItemInput = z.infer<typeof updateItemSchema>;

export const reorderSchema = z.object({
  day: z.coerce.number().int().min(1),
  itemIds: z.array(id).min(1).max(100),
});
