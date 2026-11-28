import { describe, expect, it } from "vitest";
import { evaluateVotes, majorityThreshold } from "./voting";

describe("majorityThreshold", () => {
  it.each([
    [1, 1],
    [2, 2],
    [3, 2],
    [4, 3],
    [5, 3],
  ])("with %i voters needs %i", (eligible, need) => {
    expect(majorityThreshold(eligible)).toBe(need);
  });
});

describe("evaluateVotes", () => {
  it("stays open below the threshold", () => {
    expect(evaluateVotes({ approvals: 1, rejections: 0, eligible: 2, canApply: true })).toBe("OPEN");
    expect(evaluateVotes({ approvals: 1, rejections: 1, eligible: 3, canApply: true })).toBe("OPEN");
  });

  it("applies once a strict majority approves", () => {
    expect(evaluateVotes({ approvals: 2, rejections: 0, eligible: 2, canApply: true })).toBe("APPLIED");
    expect(evaluateVotes({ approvals: 2, rejections: 1, eligible: 3, canApply: true })).toBe("APPLIED");
  });

  it("does not treat a tie as a majority", () => {
    expect(evaluateVotes({ approvals: 2, rejections: 2, eligible: 4, canApply: true })).toBe("OPEN");
  });

  it("rejects once a strict majority rejects", () => {
    expect(evaluateVotes({ approvals: 0, rejections: 2, eligible: 3, canApply: true })).toBe("REJECTED");
  });

  it("never applies a proposal without a free slot", () => {
    expect(evaluateVotes({ approvals: 3, rejections: 0, eligible: 3, canApply: false })).toBe("OPEN");
    expect(evaluateVotes({ approvals: 0, rejections: 2, eligible: 3, canApply: false })).toBe("REJECTED");
  });

  it("stays open when nobody can vote", () => {
    expect(evaluateVotes({ approvals: 0, rejections: 0, eligible: 0, canApply: true })).toBe("OPEN");
  });
});
