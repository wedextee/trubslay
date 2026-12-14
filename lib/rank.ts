export type Tally = { nomineeId: string; votes: number; pct: number };

/** Голоса по номинантам одной номинации: по убыванию, проценты от всех голосов.
 *  Ничьи сохраняют порядок номинантов (поле position). */
export function tallyVotes(nomineeIds: string[], votedIds: string[]): Tally[] {
  const counts = new Map(nomineeIds.map((id) => [id, 0]));
  for (const id of votedIds) {
    if (counts.has(id)) counts.set(id, counts.get(id)! + 1);
  }
  const total = votedIds.length;
  return nomineeIds
    .map((id) => {
      const votes = counts.get(id)!;
      return { nomineeId: id, votes, pct: total ? Math.round((votes / total) * 100) : 0 };
    })
    .sort((a, b) => b.votes - a.votes);
}
