import { z } from "zod";
import { dateOnly } from "./common";

export const createDisruptionSchema = z
  .object({
    location: z.string().trim().min(2, "Name the place").max(80),
    startDate: dateOnly,
    endDate: dateOnly,
    type: z.enum(["WEATHER", "TRANSPORT", "CLOSURE", "STRIKE"]),
    severity: z.enum(["LOW", "MEDIUM", "HIGH"]).default("MEDIUM"),
    note: z
      .string()
      .trim()
      .max(300)
      .nullish()
      .transform((v) => (v ? v : null)),
  })
  .refine((d) => d.endDate >= d.startDate, { message: "The end date can't be before the start", path: ["endDate"] });
export type CreateDisruptionInput = z.infer<typeof createDisruptionSchema>;

export const voteSchema = z.object({ value: z.enum(["APPROVE", "REJECT"]) });
