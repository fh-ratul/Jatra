import { describe, expect, it } from "vitest";
import { findNextFreeSlot, slotKey } from "./free-slot";

const none = new Set<string>();
const noDays = new Set<number>();

describe("findNextFreeSlot", () => {
  it("moves past a blocked day to the first free slot", () => {
    expect(
      findNextFreeSlot({ fromDay: 2, fromTime: "08:00", dayCount: 3, occupied: none, blockedDays: new Set([2]) }),
    ).toEqual({ day: 3, time: "08:00" });
  });

  it("skips occupied slots", () => {
    const occupied = new Set([slotKey(3, "08:00"), slotKey(3, "09:00")]);
    expect(findNextFreeSlot({ fromDay: 2, fromTime: "11:00", dayCount: 3, occupied, blockedDays: new Set([2]) })).toEqual({
      day: 3,
      time: "10:00",
    });
  });

  it("stays on the same day after the original time when the day is not blocked", () => {
    expect(findNextFreeSlot({ fromDay: 1, fromTime: "15:00", dayCount: 3, occupied: none, blockedDays: noDays })).toEqual({
      day: 1,
      time: "16:00",
    });
  });

  it("returns null when nothing is free before the trip ends", () => {
    expect(findNextFreeSlot({ fromDay: 3, fromTime: "08:00", dayCount: 3, occupied: none, blockedDays: new Set([3]) })).toBeNull();
    expect(findNextFreeSlot({ fromDay: 1, fromTime: "20:00", dayCount: 1, occupied: none, blockedDays: noDays })).toBeNull();
  });
});
