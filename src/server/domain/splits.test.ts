import { describe, expect, it } from "vitest";
import { customSplitProblem, equalSplit } from "./splits";

describe("equalSplit", () => {
  it("splits evenly when it divides", () => {
    expect(equalSplit(9000, ["c", "a", "b"])).toEqual([
      { userId: "a", amount: 3000 },
      { userId: "b", amount: 3000 },
      { userId: "c", amount: 3000 },
    ]);
  });

  it("gives leftover taka to the first participants by id and always sums exactly", () => {
    const shares = equalSplit(1001, ["z", "y", "x"]);
    expect(shares).toEqual([
      { userId: "x", amount: 334 },
      { userId: "y", amount: 334 },
      { userId: "z", amount: 333 },
    ]);
    expect(shares.reduce((s, x) => s + x.amount, 0)).toBe(1001);
  });

  it("ignores duplicate ids and handles no participants", () => {
    expect(equalSplit(100, ["a", "a"])).toEqual([{ userId: "a", amount: 100 }]);
    expect(equalSplit(100, [])).toEqual([]);
  });
});

describe("customSplitProblem", () => {
  it("accepts shares that add up exactly", () => {
    expect(customSplitProblem(1850, [{ userId: "a", amount: 700 }, { userId: "b", amount: 650 }, { userId: "c", amount: 500 }])).toBeNull();
  });

  it("reports the first problem", () => {
    expect(customSplitProblem(100, [])).toBe("EMPTY");
    expect(customSplitProblem(100, [{ userId: "a", amount: 50 }, { userId: "a", amount: 50 }])).toBe("DUPLICATE_USER");
    expect(customSplitProblem(100, [{ userId: "a", amount: 0 }, { userId: "b", amount: 100 }])).toBe("NON_POSITIVE_SHARE");
    expect(customSplitProblem(100, [{ userId: "a", amount: 40 }, { userId: "b", amount: 50 }])).toBe("SUM_MISMATCH");
  });
});
