import test from 'node:test';
import assert from 'node:assert/strict';
import { seoHead } from '../lib/story-seo.js';

const page = '<head><link rel="canonical" href="https://crickangle.com/about"></head>';
const story = { id: 'x', title: 'A </script> headline', summary: 's', at: 0 };

test('a story gets its own address and safe structured data', () => {
  const html = seoHead(page, story, '/story/x');
  assert.ok(html.includes('href="https://crickangle.com/story/x"'));
  assert.ok(!html.includes('/about'));
  assert.ok(!html.includes('A </script>'));
});

test('a missing story is hidden from search', () => {
  assert.ok(seoHead(page, null, '/story/none').includes('noindex'));
});
