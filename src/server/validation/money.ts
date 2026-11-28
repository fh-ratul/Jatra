import { z } from "zod";
import { id, taka } from "./common";

const base = {
  description: z.string().trim().min(1, "What was it for?").max(120),
  amount: taka(),
  paidById: id,
};

export const createExpenseSchema = z.discriminatedUnion("splitType", [
  z.object({ ...base, splitType: z.literal("EQUAL"), participantIds: z.array(id).min(1, "Pick who shares it").max(50) }),
  z.object({
    ...base,
    splitType: z.literal("CUSTOM"),
    shares: z.array(z.object({ userId: id, amount: taka() })).min(1).max(50),
  }),
]);
export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;

export const createSettlementSchema = z
  .object({ fromUserId: id, toUserId: id, amount: taka() })
  .refine((s) => s.fromUserId !== s.toUserId, { message: "Someone can't pay themselves", path: ["toUserId"] });
export type CreateSettlementInput = z.infer<typeof createSettlementSchema>;
