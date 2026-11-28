export type VoteOutcome = "OPEN" | "APPLIED" | "REJECTED";

/** Votes needed for a majority of the eligible voters (owner + editors): strictly more than half. */
export function majorityThreshold(eligible: number): number {
  return Math.floor(eligible / 2) + 1;
}

/**
 * Decide a proposal from its tally. Approvals win first; a proposal with no free slot
 * (canApply = false) can only be rejected.
 */
export function evaluateVotes(tally: { approvals: number; rejections: number; eligible: number; canApply: boolean }): VoteOutcome {
  if (tally.eligible <= 0) return "OPEN";
  const need = majorityThreshold(tally.eligible);
  if (tally.canApply && tally.approvals >= need) return "APPLIED";
  if (tally.rejections >= need) return "REJECTED";
  return "OPEN";
}
