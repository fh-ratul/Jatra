export type Share = { userId: string; amount: number };

/**
 * Equal split in whole taka. Leftover taka (amount % n) go one each to the first participants
 * in a stable order (sorted by user id), so the shares always add up to the amount exactly.
 */
export function equalSplit(amount: number, userIds: string[]): Share[] {
  const ids = [...new Set(userIds)].sort();
  if (ids.length === 0) return [];
  const base = Math.floor(amount / ids.length);
  const remainder = amount - base * ids.length;
  return ids.map((userId, i) => ({ userId, amount: base + (i < remainder ? 1 : 0) }));
}

export type SplitProblem = "EMPTY" | "DUPLICATE_USER" | "NON_POSITIVE_SHARE" | "SUM_MISMATCH";

/** Returns the first problem with a custom split, or null when it is valid. */
export function customSplitProblem(amount: number, shares: Share[]): SplitProblem | null {
  if (shares.length === 0) return "EMPTY";
  if (new Set(shares.map((s) => s.userId)).size !== shares.length) return "DUPLICATE_USER";
  if (shares.some((s) => !Number.isInteger(s.amount) || s.amount <= 0)) return "NON_POSITIVE_SHARE";
  if (shares.reduce((sum, s) => sum + s.amount, 0) !== amount) return "SUM_MISMATCH";
  return null;
}
