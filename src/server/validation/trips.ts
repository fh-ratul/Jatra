import { z } from "zod";
import { dateOnly, tripRole } from "./common";

const MAX_TRIP_DAYS = 30;

export const createTripSchema = z
  .object({
    name: z.string().trim().min(1, "Give the trip a name").max(80),
    destination: z.string().trim().min(1, "Where are you going?").max(80),
    startDate: dateOnly,
    endDate: dateOnly,
  })
  .refine((t) => t.endDate >= t.startDate, { message: "The trip can't end before it starts", path: ["endDate"] })
  .refine(
    (t) => (Date.parse(t.endDate) - Date.parse(t.startDate)) / 86_400_000 < MAX_TRIP_DAYS,
    { message: `Trips can be at most ${MAX_TRIP_DAYS} days`, path: ["endDate"] },
  );
export type CreateTripInput = z.infer<typeof createTripSchema>;

export const updateTripSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  destination: z.string().trim().min(1).max(80).optional(),
});
export type UpdateTripInput = z.infer<typeof updateTripSchema>;

export const changeRoleSchema = z.object({ role: tripRole });

export const createInviteSchema = z.object({
  role: z.enum(["EDITOR", "VIEWER"]).default("EDITOR"),
  expiresInDays: z.coerce.number().int().min(1).max(30).default(7),
});
export type CreateInviteInput = z.infer<typeof createInviteSchema>;

export const joinInviteSchema = z.object({ code: z.string().trim().min(6).max(16) });
