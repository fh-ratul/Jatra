import "server-only";
import { db } from "@/server/db";
import { customSplitProblem, equalSplit, type SplitProblem } from "@/server/domain/splits";
import { badRequest, forbidden, notFound } from "@/server/http";
import { notifyUsers } from "@/server/services/notifications";
import type { CreateExpenseInput, CreateSettlementInput } from "@/server/validation/money";

const taka = new Intl.NumberFormat("en-BD", { maximumFractionDigits: 0 });
const bdt = (n: number) => `৳${taka.format(n)}`;

const splitMessage: Record<SplitProblem, string> = {
  EMPTY: "Add at least one share",
  DUPLICATE_USER: "Each person can only have one share",
  NON_POSITIVE_SHARE: "Shares must be whole taka above zero",
  SUM_MISMATCH: "The shares must add up to the total",
};

async function memberIdsOf(tripId: string) {
  const members = await db.tripMember.findMany({ where: { tripId }, select: { userId: true } });
  return new Set(members.map((m) => m.userId));
}

export async function addExpense(tripId: string, actor: { id: string; name: string }, input: CreateExpenseInput) {
  const members = await memberIdsOf(tripId);
  if (!members.has(input.paidById)) throw badRequest("The person who paid must be on the trip");

  let shares: { userId: string; amount: number }[];
  if (input.splitType === "EQUAL") {
    if (input.participantIds.some((id) => !members.has(id))) throw badRequest("Everyone sharing must be on the trip");
    shares = equalSplit(input.amount, input.participantIds);
  } else {
    if (input.shares.some((s) => !members.has(s.userId))) throw badRequest("Everyone sharing must be on the trip");
    const problem = customSplitProblem(input.amount, input.shares);
    if (problem) throw badRequest(splitMessage[problem]);
    shares = input.shares;
  }

  return db.$transaction(async (tx) => {
    const expense = await tx.expense.create({
      data: {
        tripId,
        paidById: input.paidById,
        createdById: actor.id,
        amount: input.amount,
        description: input.description,
        splitType: input.splitType,
        splits: { create: shares },
      },
      include: { trip: { select: { name: true } } },
    });
    await notifyUsers(
      tx,
      [...members].filter((id) => id !== actor.id),
      {
        type: "EXPENSE",
        message: `${actor.name} added “${input.description}” (${bdt(input.amount)}) to ${expense.trip.name}`,
        link: `/trips/${tripId}?tab=expenses`,
      },
    );
    return { id: expense.id };
  });
}

export async function deleteExpense(tripId: string, expenseId: string) {
  const { count } = await db.expense.deleteMany({ where: { id: expenseId, tripId } });
  if (count === 0) throw notFound("Expense not found");
}

/** Record a payment between two members. Only the payer, the payee or the owner may record it. */
export async function recordSettlement(
  tripId: string,
  actor: { id: string; name: string; isOwner: boolean },
  input: CreateSettlementInput,
) {
  if (!actor.isOwner && actor.id !== input.fromUserId && actor.id !== input.toUserId) {
    throw forbidden("Only the people paying, getting paid, or the owner can record this");
  }
  const members = await memberIdsOf(tripId);
  if (!members.has(input.fromUserId) || !members.has(input.toUserId)) throw badRequest("Both people must be on the trip");

  return db.$transaction(async (tx) => {
    const settlement = await tx.settlement.create({
      data: { tripId, ...input, createdById: actor.id },
      include: { fromUser: { select: { name: true } }, toUser: { select: { name: true } }, trip: { select: { name: true } } },
    });
    await notifyUsers(
      tx,
      [input.fromUserId, input.toUserId].filter((id) => id !== actor.id),
      {
        type: "SETTLEMENT",
        message: `${settlement.fromUser.name} paid ${settlement.toUser.name} ${bdt(input.amount)} for ${settlement.trip.name}`,
        link: `/trips/${tripId}?tab=expenses`,
      },
    );
    return { id: settlement.id };
  });
}
