import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tallyVotes } from './rank.ts';

test('считает голоса и проценты', () => {
  const r = tallyVotes(['a', 'b', 'c'], ['b', 'b', 'a']);
  assert.deepEqual(r, [
    { nomineeId: 'b', votes: 2, pct: 67 },
    { nomineeId: 'a', votes: 1, pct: 33 },
    { nomineeId: 'c', votes: 0, pct: 0 },
  ]);
});

test('ничья держит порядок номинантов', () => {
  const r = tallyVotes(['a', 'b'], ['a', 'b']);
  assert.deepEqual(r.map((x) => x.nomineeId), ['a', 'b']);
});

test('без голосов — нули, не деление на ноль', () => {
  assert.deepEqual(tallyVotes(['a'], []), [{ nomineeId: 'a', votes: 0, pct: 0 }]);
});

test('чужие nominee_id игнорируются', () => {
  assert.deepEqual(tallyVotes(['a'], ['zzz']), [{ nomineeId: 'a', votes: 0, pct: 0 }]);
});
