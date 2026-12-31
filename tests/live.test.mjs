import test from 'node:test';
import assert from 'node:assert/strict';
import { progress, keepForward } from '../lib/live.js';
import { mergeMatches } from '../lib/matches.js';

const match = extra => ({ id: 'a', teams: ['India', 'Sri Lanka'], matchStarted: true, dateTimeGMT: '2026-12-30T09:00:00', ...extra });

test('a newer SportScore score replaces an older CricketData score', () => {
  const old = match({ score: [{ inning: 'India Inning 1', r: 90, w: 2 }] });
  const [m] = mergeMatches([old], [match({ id: 'ss-a', ss: ['120/3', ''] })]);
  assert.deepEqual(m.ss, ['120/3', '']);
});

test('a second innings is ahead of a first innings', () => {
  assert.ok(progress('355 & 4/0') > progress('355'));
});

test('a score does not go backwards, but a lasting correction is accepted', () => {
  const before = [match({ ss: ['120/3', ''] })];
  const [held] = keepForward([match({ ss: ['110/3', ''] })], before, 1000);
  assert.equal(held.ss[0], '120/3');
  const [fixed] = keepForward([match({ ss: ['119/3', ''] })], [held], 1000 + 11 * 60e3);
  assert.equal(fixed.ss[0], '119/3');
});
