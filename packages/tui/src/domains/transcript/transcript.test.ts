import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { ToolItem } from 'domains/transcript/types';

import { plain } from '../../terminal/text';
import { transcriptLines } from './transcript';

function makeTool(key: string, overrides: Partial<ToolItem> = {}): ToolItem {
  return {
    kind: 'tool',
    key,
    id: key,
    name: 'Bash',
    preview: 'ls   -la',
    result: null,
    isSubagent: false,
    ...overrides,
  };
}

const TOOLS: ToolItem[] = [
  makeTool('a', { input: { command: 'ls\n-la', depth: 2 } }),
  makeTool('b', {
    name: 'Read',
    input: 'notes.md',
    preview: 'notes.md',
    result: { content: '', isError: false },
  }),
  makeTool('c', {
    name: 'Edit',
    input: null,
    preview: 'app.ts',
    result: { content: 'no such file\nat line 3', isError: true },
  }),
];

function readScreen(tools: ToolItem[], expanded: string[], isRunning: boolean): string[] {
  return transcriptLines(tools, tools.length, new Set(expanded), 40, isRunning).map(({ line }) =>
    plain(line).trimEnd(),
  );
}

test('a collapsed tool shows its name and preview, and marks a pending result while the run works', () => {
  assert.deepEqual(readScreen(TOOLS, [], true), [
    '',
    'TRANSCRIPT  3 events',
    '▸ Bash  ls -la                 … running',
    '▸ Read  notes.md',
    '▸ Edit  app.ts                   ✗ error',
  ]);
  assert.deepEqual(readScreen(TOOLS, [], false).slice(2), [
    '▸ Bash  ls -la',
    '▸ Read  notes.md',
    '▸ Edit  app.ts                   ✗ error',
  ]);
});

test('an expanded tool shows its input and its result, error or the lack of one', () => {
  assert.deepEqual(readScreen(TOOLS, ['a', 'b', 'c'], true).slice(2), [
    '▾ Bash  ls -la                 … running',
    '  │ Input',
    '  │ command:',
    '  │   ls',
    '  │   -la',
    '  │ depth: 2',
    '  │ Result',
    '  │ waiting for the result…',
    '▾ Read  notes.md',
    '  │ Input',
    '  │ "notes.md"',
    '  │ Result',
    '  │ (empty)',
    '▾ Edit  app.ts                   ✗ error',
    '  │ Input',
    '  │ null',
    '  │ Error',
    '  │ no such file',
    '  │ at line 3',
  ]);
  assert.deepEqual(readScreen(TOOLS.slice(0, 1), ['a'], false).slice(-2), [
    '  │ Result',
    '  │ no result',
  ]);
});
