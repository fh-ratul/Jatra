import { describe, expect, it } from "vitest";
import { inviteCodeFromBytes, INVITE_ALPHABET, normalizeInviteCode } from "./invite-code";
import { judgeQuote, percentile, summarizePrices } from "./price-stats";

describe("percentile", () => {
  it("interpolates between ranks", () => {
    expect(percentile([1500, 1700, 1800, 1800, 2000, 2000, 2200, 2500], 0.25)).toBe(1775);
    expect(percentile([1500, 1700, 1800, 1800, 2000, 2000, 2200, 2500], 0.5)).toBe(1900);
    expect(percentile([1500, 1700, 1800, 1800, 2000, 2000, 2200, 2500], 0.75)).toBe(2050);
  });

  it("returns the only value for a single report", () => {
    expect(percentile([80], 0.25)).toBe(80);
  });
});

describe("summarizePrices", () => {
  it("summarizes unsorted amounts in whole taka", () => {
    expect(summarizePrices([900, 600, 1000, 700, 800, 750])).toEqual({
      count: 6,
      min: 600,
      max: 1000,
      p25: 713,
      median: 775,
      p75: 875,
    });
  });

  it("returns null with no reports", () => {
    expect(summarizePrices([])).toBeNull();
  });
});

describe("judgeQuote", () => {
  const summary = { count: 8, min: 1500, max: 2500, p25: 1775, median: 1900, p75: 2050 };

  it("flags quotes above p75 × 1.2 as overpriced", () => {
    expect(judgeQuote(2600, summary)).toEqual({ verdict: "OVERPRICED", limit: 2460 });
  });

  it("treats the limit itself as fair", () => {
    expect(judgeQuote(2460, summary).verdict).toBe("FAIR");
  });

  it("calls a quote under p25 a good deal", () => {
    expect(judgeQuote(1600, summary).verdict).toBe("GOOD_DEAL");
  });

  it("has no verdict without data", () => {
    expect(judgeQuote(100, null)).toEqual({ verdict: "NO_DATA", limit: null });
  });
});

describe("invite codes", () => {
  it("builds 8-character codes from the unambiguous alphabet", () => {
    const code = inviteCodeFromBytes(new Uint8Array([0, 1, 2, 30, 31, 255, 100, 7]));
    expect(code).toHaveLength(8);
    expect([...code].every((ch) => INVITE_ALPHABET.includes(ch))).toBe(true);
    expect(code).not.toMatch(/[01OIL]/);
  });

  it("normalizes typed codes", () => {
    expect(normalizeInviteCode(" sylh-et26 ")).toBe("SYLHET26");
  });
});
