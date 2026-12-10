import assert from 'node:assert/strict';
import { test } from 'node:test';

import { routineNameSchema } from 'domains/routine/ids';
import { runIdSchema } from 'domains/run/ids';
import { buildRunHtml } from './run-html';

const run = {
  routine: routineNameSchema.parse('bug-fix-pickup'),
  id: runIdSchema.parse('20261126T113011Z-b4n4'),
};

test('renders the Markdown as one page, with GitHub tables', async () => {
  const html = await buildRunHtml(run, ['# Title', '| a | b |\n| - | - |\n| 1 | 2 |']);

  assert.match(html, /<title>bug-fix-pickup · 20261126T113011Z-b4n4<\/title>/);
  assert.match(html, /<h1>Title<\/h1>/);
  assert.match(html, /<td>1<\/td>\n<td>2<\/td>/);
});

test('shows HTML and links from the run as text, so opening the page runs nothing', async () => {
  const html = await buildRunHtml(run, [
    'The agent wrote <script>alert(1)</script> and [a link](javascript:alert(1)).',
  ]);

  assert.doesNotMatch(html, /<script>|javascript:/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
});
