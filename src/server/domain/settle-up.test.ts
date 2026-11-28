import { describe, expect, it } from "vitest";
import { computeBalances, settleUp, type Transfer } from "./settle-up";

function applyTransfers(nets: Record<string, number>, transfers: Transfer[]) {
  const out = { ...nets };
  for (const t of transfers) {
    out[t.fromUserId] += t.amount;
    out[t.toUserId] -= t.amount;
  }
  return out;
}

describe("computeBalances", () => {
  it("nets paid against owed and includes members with no activity", () => {
    const balances = computeBalances(
      ["rahim", "karim", "nadia", "tanvir"],
      [
        { paidById: "rahim", amount: 9000, splits: [{ userId: "rahim", amount: 3000 }, { userId: "karim", amount: 3000 }, { userId: "nadia", amount: 3000 }] },
        { paidById: "karim", amount: 2400, splits: [{ userId: "rahim", amount: 800 }, { userId: "karim", amount: 800 }, { userId: "nadia", amount: 800 }] },
      ],
      [],
    );
    const byId = Object.fromEntries(balances.map((b) => [b.userId, b]));
    expect(byId.rahim).toEqual({ userId: "rahim", paid: 9000, owed: 3800, net: 5200 });
    expect(byId.karim.net).toBe(-1400);
    expect(byId.nadia.net).toBe(-3800);
    expect(byId.tanvir).toEqual({ userId: "tanvir", paid: 0, owed: 0, net: 0 });
    expect(balances.reduce((s, b) => s + b.net, 0)).toBe(0);
  });

  it("counts recorded settlements: the payer's debt shrinks, the payee is owed less", () => {
    const balances = computeBalances(
      ["a", "b"],
      [{ paidById: "a", amount: 1000, splits: [{ userId: "a", amount: 500 }, { userId: "b", amount: 500 }] }],
      [{ fromUserId: "b", toUserId: "a", amount: 200 }],
    );
    expect(balances.find((b) => b.userId === "a")?.net).toBe(300);
    expect(balances.find((b) => b.userId === "b")?.net).toBe(-300);
  });
});

describe("settleUp", () => {
  it("returns nothing when everyone is square", () => {
    expect(settleUp([{ userId: "a", net: 0 }, { userId: "b", net: 0 }])).toEqual([]);
  });

  it("matches the largest debtor with the largest creditor", () => {
    const transfers = settleUp([
      { userId: "rahim", net: 3500 },
      { userId: "karim", net: -1050 },
      { userId: "nadia", net: -2450 },
    ]);
    expect(transfers).toEqual([
      { fromUserId: "nadia", toUserId: "rahim", amount: 2450 },
      { fromUserId: "karim", toUserId: "rahim", amount: 1050 },
    ]);
  });

  it("clears every balance in at most n − 1 transfers", () => {
    const nets = { a: 700, b: 300, c: -400, d: -350, e: -250 };
    const transfers = settleUp(Object.entries(nets).map(([userId, net]) => ({ userId, net })));
    expect(transfers.length).toBeLessThanOrEqual(Object.keys(nets).length - 1);
    expect(Object.values(applyTransfers(nets, transfers)).every((v) => v === 0)).toBe(true);
    expect(transfers.every((t) => t.amount > 0)).toBe(true);
  });

  it("is deterministic when balances tie", () => {
    const input = [
      { userId: "b", net: 100 },
      { userId: "a", net: 100 },
      { userId: "c", net: -200 },
    ];
    expect(settleUp(input)).toEqual(settleUp([...input].reverse()));
    expect(settleUp(input)[0]).toEqual({ fromUserId: "c", toUserId: "a", amount: 100 });
  });
});
