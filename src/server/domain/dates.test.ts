import { describe, expect, it } from "vitest";
import { addDays, dateOfTripDay, formatDateOnly, parseDateOnly, tripLength } from "./dates";
import { normalize, priceItemKey } from "./normalize";

describe("dates", () => {
  it("parses and formats calendar dates in UTC", () => {
    expect(formatDateOnly(parseDateOnly("2026-12-31"))).toBe("2026-12-31");
  });

  it("rejects malformed or impossible dates", () => {
    expect(() => parseDateOnly("2026-02-30")).toThrow();
    expect(() => parseDateOnly("31/12/2026")).toThrow();
  });

  it("adds days across month and year boundaries", () => {
    expect(formatDateOnly(addDays(parseDateOnly("2026-12-30"), 3))).toBe("2027-01-02");
  });

  it("maps 1-based trip days to dates", () => {
    const start = parseDateOnly("2026-12-10");
    expect(formatDateOnly(dateOfTripDay(start, 1))).toBe("2026-12-10");
    expect(formatDateOnly(dateOfTripDay(start, 3))).toBe("2026-12-12");
  });

  it("counts trip length inclusively", () => {
    expect(tripLength(parseDateOnly("2026-12-10"), parseDateOnly("2026-12-12"))).toBe(3);
    expect(tripLength(parseDateOnly("2026-12-10"), parseDateOnly("2026-12-10"))).toBe(1);
  });
});

describe("normalize", () => {
  it("trims, lowercases and collapses whitespace", () => {
    expect(normalize("  CNG   Sylhet to\tJaflong ")).toBe("cng sylhet to jaflong");
  });

  it("builds a stable price key", () => {
    expect(priceItemKey("CNG Sylhet to Jaflong", " Sylhet ")).toBe(
      priceItemKey("cng  sylhet to jaflong", "SYLHET"),
    );
  });
});
