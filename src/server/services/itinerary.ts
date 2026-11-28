import "server-only";
import { db } from "@/server/db";
import { badRequest, notFound } from "@/server/http";
import { getTripDates } from "@/server/services/trips";
import type { CreateItemInput, UpdateItemInput } from "@/server/validation/itinerary";

function assertDayInTrip(day: number, dayCount: number) {
  if (day > dayCount) throw badRequest(`This trip only has ${dayCount} ${dayCount === 1 ? "day" : "days"}`);
}

async function nextPosition(tripId: string, day: number) {
  const last = await db.itineraryItem.findFirst({ where: { tripId, day }, orderBy: { position: "desc" }, select: { position: true } });
  return (last?.position ?? -1) + 1;
}

export async function addItem(tripId: string, input: CreateItemInput) {
  const { dayCount } = await getTripDates(tripId);
  assertDayInTrip(input.day, dayCount);
  return db.itineraryItem.create({
    data: { ...input, tripId, position: await nextPosition(tripId, input.day) },
    select: { id: true },
  });
}

/**
 * Edit a stop. Moving an affected stop by hand settles it: it goes back to planned and any
 * open re-plan proposal for it is closed as rejected.
 */
export async function updateItem(tripId: string, itemId: string, userId: string, input: UpdateItemInput) {
  const item = await db.itineraryItem.findFirst({ where: { id: itemId, tripId } });
  if (!item) throw notFound("Stop not found");
  const { dayCount } = await getTripDates(tripId);
  if (input.day !== undefined) assertDayInTrip(input.day, dayCount);

  const moved =
    (input.day !== undefined && input.day !== item.day) ||
    (input.startTime !== undefined && input.startTime !== item.startTime);
  const settlesAffected = item.status === "AFFECTED" && (moved || input.status !== undefined);
  const position = input.day !== undefined && input.day !== item.day ? await nextPosition(tripId, input.day) : undefined;

  return db.$transaction(async (tx) => {
    if (settlesAffected) {
      await tx.changeProposal.updateMany({
        where: { itemId, status: "OPEN" },
        data: { status: "REJECTED", resolvedAt: new Date(), resolvedById: userId },
      });
    }
    return tx.itineraryItem.update({
      where: { id: itemId },
      data: {
        ...input,
        ...(position !== undefined ? { position } : {}),
        ...(settlesAffected && input.status === undefined ? { status: "PLANNED" as const } : {}),
      },
      select: { id: true },
    });
  });
}

export async function deleteItem(tripId: string, itemId: string) {
  const { count } = await db.itineraryItem.deleteMany({ where: { id: itemId, tripId } });
  if (count === 0) throw notFound("Stop not found");
}

/** Set the order of one day's stops. `itemIds` must be exactly that day's stops. */
export async function reorderDay(tripId: string, day: number, itemIds: string[]) {
  const current = await db.itineraryItem.findMany({ where: { tripId, day }, select: { id: true } });
  const expected = new Set(current.map((i) => i.id));
  if (itemIds.length !== expected.size || new Set(itemIds).size !== itemIds.length || itemIds.some((id) => !expected.has(id))) {
    throw badRequest("The list must contain every stop of that day exactly once");
  }
  await db.$transaction(itemIds.map((id, position) => db.itineraryItem.update({ where: { id }, data: { position } })));
}
