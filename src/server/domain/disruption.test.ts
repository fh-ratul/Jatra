import { describe, expect, it } from "vitest";
import { parseDateOnly } from "./dates";
import { blockedTripDays, matchesDisruption } from "./disruption";

const tripStart = parseDateOnly("2026-12-09"); // day 1 = 9 Dec, day 2 = 10 Dec, day 3 = 11 Dec
const jaflongOn10th = {
  location: "Jaflong",
  startDate: parseDateOnly("2026-12-10"),
  endDate: parseDateOnly("2026-12-10"),
};

describe("matchesDisruption", () => {
  it("matches an item whose location contains the place, on a day inside the window", () => {
    expect(matchesDisruption({ day: 2, location: "Zero Point, Jaflong, Sylhet", status: "PLANNED" }, tripStart, jaflongOn10th)).toBe(true);
  });

  it("ignores case and extra whitespace", () => {
    expect(matchesDisruption({ day: 2, location: "  sylhet to   JAFLONG ", status: "PLANNED" }, tripStart, jaflongOn10th)).toBe(true);
    expect(
      matchesDisruption({ day: 2, location: "Jaflong", status: "PLANNED" }, tripStart, { ...jaflongOn10th, location: " jaflong " }),
    ).toBe(true);
  });

  it("does not match other places or other days", () => {
    expect(matchesDisruption({ day: 2, location: "Lalakhal, Sylhet", status: "PLANNED" }, tripStart, jaflongOn10th)).toBe(false);
    expect(matchesDisruption({ day: 1, location: "Jaflong", status: "PLANNED" }, tripStart, jaflongOn10th)).toBe(false);
    expect(matchesDisruption({ day: 3, location: "Jaflong", status: "PLANNED" }, tripStart, jaflongOn10th)).toBe(false);
  });

  it("treats the window as inclusive on both ends", () => {
    const window = { location: "Sylhet", startDate: parseDateOnly("2026-12-09"), endDate: parseDateOnly("2026-12-10") };
    expect(matchesDisruption({ day: 1, location: "Sylhet", status: "PLANNED" }, tripStart, window)).toBe(true);
    expect(matchesDisruption({ day: 2, location: "Sylhet", status: "PLANNED" }, tripStart, window)).toBe(true);
    expect(matchesDisruption({ day: 3, location: "Sylhet", status: "PLANNED" }, tripStart, window)).toBe(false);
  });

  it("skips cancelled items but still matches already-affected ones", () => {
    expect(matchesDisruption({ day: 2, location: "Jaflong", status: "CANCELLED" }, tripStart, jaflongOn10th)).toBe(false);
    expect(matchesDisruption({ day: 2, location: "Jaflong", status: "AFFECTED" }, tripStart, jaflongOn10th)).toBe(true);
  });

  it("never matches an empty place", () => {
    expect(matchesDisruption({ day: 2, location: "Jaflong", status: "PLANNED" }, tripStart, { ...jaflongOn10th, location: "   " })).toBe(false);
  });

  it("handles windows that cross a month boundary", () => {
    const start = parseDateOnly("2026-12-30");
    const window = { location: "Sajek", startDate: parseDateOnly("2026-12-31"), endDate: parseDateOnly("2027-01-01") };
    expect(matchesDisruption({ day: 3, location: "Sajek", status: "PLANNED" }, start, window)).toBe(true);
    expect(matchesDisruption({ day: 4, location: "Sajek", status: "PLANNED" }, start, window)).toBe(false);
  });
});

describe("blockedTripDays", () => {
  it("lists the trip days inside the window", () => {
    expect([...blockedTripDays(tripStart, 3, jaflongOn10th)]).toEqual([2]);
  });
});
