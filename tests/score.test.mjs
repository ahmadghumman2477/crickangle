import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// match.js is a browser script, so load only its score function.
const source = fs.readFileSync(new URL('../public/match.js', import.meta.url), 'utf8');
const code = [/const mClean=.*;/, /function mScores\(m\)\{[\s\S]*?\n\}/].map(r => source.match(r)[0]).join('\n');
const mScores = vm.runInNewContext(code + '; mScores');

test('two innings are joined', () => {
  const [a] = mScores({ teams: ['A', 'B'], score: [{ inning: 'A Inning 1', r: 355, w: 10 }, { inning: 'A Inning 2', r: 512, w: 8 }] });
  assert.equal(a.r, '512/8');
  assert.equal(a.p, '355');
});

test('a team that has not batted has an empty score', () => {
  const [, b] = mScores({ teams: ['A', 'B'], score: [] });
  assert.equal(b.r, '');
});
