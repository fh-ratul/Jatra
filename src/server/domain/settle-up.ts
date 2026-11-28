export type LedgerExpense = { paidById: string; amount: number; splits: { userId: string; amount: number }[] };
export type LedgerSettlement = { fromUserId: string; toUserId: string; amount: number };
export type Balance = { userId: string; paid: number; owed: number; net: number };
export type Transfer = { fromUserId: string; toUserId: string; amount: number };

/**
 * Per-member balance. net = paid − owed + settlements sent − settlements received.
 * Positive net: the group owes this person. Every member gets a row, even with no activity.
 */
export function computeBalances(
  memberIds: string[],
  expenses: LedgerExpense[],
  settlements: LedgerSettlement[],
): Balance[] {
  const rows = new Map<string, Balance>();
  const row = (userId: string) => {
    let r = rows.get(userId);
    if (!r) {
      r = { userId, paid: 0, owed: 0, net: 0 };
      rows.set(userId, r);
    }
    return r;
  };
  memberIds.forEach(row);

  for (const e of expenses) {
    row(e.paidById).paid += e.amount;
    for (const s of e.splits) row(s.userId).owed += s.amount;
  }
  for (const r of rows.values()) r.net = r.paid - r.owed;
  for (const s of settlements) {
    row(s.fromUserId).net += s.amount;
    row(s.toUserId).net -= s.amount;
  }
  return [...rows.values()];
}

/**
 * Greedy settle-up: repeatedly pay the largest creditor from the largest debtor.
 * Produces at most n − 1 transfers. Ties break on user id so the result is deterministic.
 */
export function settleUp(balances: Pick<Balance, "userId" | "net">[]): Transfer[] {
  const debtors = balances.filter((b) => b.net < 0).map((b) => ({ id: b.userId, left: -b.net }));
  const creditors = balances.filter((b) => b.net > 0).map((b) => ({ id: b.userId, left: b.net }));
  const largest = (list: { id: string; left: number }[]) =>
    list.reduce<{ id: string; left: number } | null>(
      (best, x) => (x.left > 0 && (!best || x.left > best.left || (x.left === best.left && x.id < best.id)) ? x : best),
      null,
    );

  const transfers: Transfer[] = [];
  for (;;) {
    const debtor = largest(debtors);
    const creditor = largest(creditors);
    if (!debtor || !creditor) break;
    const amount = Math.min(debtor.left, creditor.left);
    transfers.push({ fromUserId: debtor.id, toUserId: creditor.id, amount });
    debtor.left -= amount;
    creditor.left -= amount;
  }
  return transfers;
}
