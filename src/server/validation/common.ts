import { z } from "zod";
import { formatDateOnly, parseDateOnly } from "@/server/domain/dates";

export const id = z.string().trim().min(1).max(64);

/** "YYYY-MM-DD" that is a real calendar date. */
export const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date like 2026-12-09")
  .refine((v) => {
    try {
      return formatDateOnly(parseDateOnly(v)) === v;
    } catch {
      return false;
    }
  }, "Not a real date");

/** "HH:mm", 24-hour. */
export const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a time like 09:00");

export const tripRole = z.enum(["OWNER", "EDITOR", "VIEWER"]);
export const taka = (max = 10_000_000) =>
  z.coerce.number().int("Whole taka only").min(1, "Must be at least ৳1").max(max, "That amount is too large");
