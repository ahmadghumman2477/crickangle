import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeMatches } from '../lib/matches.js';

const match = extra => ({ id: 'a', teams: ['India', 'Sri Lanka'], status: '', dateTimeGMT: '2026-12-30T09:00:00', ...extra });

test('the same match from two providers appears once', () => {
  const out = mergeMatches([match()], [match({ id: 'ss-a', ss: ['10/0', ''] })]);
  assert.equal(out.length, 1);
  assert.deepEqual(out[0].ss, ['10/0', '']);
});

test('scores follow the team when providers list teams in reverse order', () => {
  const out = mergeMatches([match()], [match({ id: 'ss-a', teams: ['Sri Lanka', 'India'], ss: ['20/1', '30/2'] })]);
  assert.deepEqual(out[0].ss, ['30/2', '20/1']);
});

test('a finished result from the second provider ends the match', () => {
  const [m] = mergeMatches([match()], [match({ id: 'ss-a', matchEnded: true })]);
  assert.equal(m.matchEnded, true);
});
