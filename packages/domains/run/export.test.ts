import assert from 'node:assert/strict';
import { test } from 'node:test';

import { routineNameSchema } from '../routine/ids';
import type { Transcript, TranscriptItem } from '../transcript/types';
import { buildRunExport, buildRunResultExport } from './export';
import { runIdSchema } from './ids';
import { makeRunRecord } from './mocks';
import { getHiddenSecretsLabel } from './secrets';
import type { RunRecord } from './types';

const ALL = { hasToolCalls: true, hasTokens: true };
const GITHUB_TOKEN = `ghp_${'a1B2'.repeat(9)}`;
const ANTHROPIC_KEY = `sk-ant-api03-${'x9Y8'.repeat(8)}`;

const finishedRun = (overrides: Partial<RunRecord> = {}): RunRecord =>
  makeRunRecord({
    id: runIdSchema.parse('20261126T113011Z-b4n4'),
    routine: routineNameSchema.parse('bug-fix-pickup'),
    trigger: 'schedule',
    startedAt: '2026-11-26T11:30:11Z',
    endedAt: '2026-11-26T11:48:11Z',
    status: 'succeeded',
    model: 'claude-opus-5-5',
    numTurns: 27,
    resultText: 'Fixed #331. Opened #490 with a test.',
    tokens: { input: 44_800, output: 93_400, cacheWrite: 396_800, cacheRead: 12_300_000 },
    ...overrides,
  });

const tool = (name: string, input: unknown, content: string, isError = false): TranscriptItem => ({
  kind: 'tool',
  key: `tool-${name}`,
  id: `tool-${name}`,
  name,
  input,
  preview: typeof input === 'object' && input !== null ? Object.values(input).join(' ') : '',
  result: { content, isError },
  isSubagent: false,
});

const text = (value: string): TranscriptItem => ({
  kind: 'text',
  key: `text-${value.length}`,
  text: value,
  isSubagent: false,
});

const transcriptOf = (items: TranscriptItem[]): Transcript => ({
  eventCount: items.length,
  items,
});

test('exports the summary, the result and the transcript with each tool call', () => {
  const run = finishedRun();
  const transcript = transcriptOf([
    {
      kind: 'init',
      key: 'init',
      model: 'claude-opus-5-5',
      cwd: '/repo',
      toolCount: 9,
      permissionMode: null,
    },
    text('Picking the oldest bug.'),
    tool('Bash', { command: 'gh issue list' }, '#331 Totals are off by one cent'),
    {
      kind: 'result',
      key: 'result',
      text: run.resultText ?? '',
      isError: false,
      costUsd: null,
      numTurns: 27,
      durationMs: 1_080_000,
    },
  ]);

  const { markdown, hiddenSecrets } = buildRunExport({ run, transcript }, ALL);

  assert.equal(
    markdown,
    [
      '# bug-fix-pickup · 20261126T113011Z-b4n4',
      '',
      '- **Status:** Succeeded',
      '- **Trigger:** Scheduled',
      '- **Started:** Thu, 26 Nov 2026 11:30:11 GMT',
      '- **Duration:** 18m 0s',
      '- **Agent:** claude',
      '- **Model:** claude-opus-5-5',
      '- **Turns:** 27',
      '- **Tokens:** 12.8M (input 44.8K, output 93.4K, cache write 396.8K, cache read 12.3M)',
      '',
      '## Result',
      '',
      'Fixed #331. Opened #490 with a test.',
      '',
      '## Transcript',
      '',
      '_Session started with claude-opus-5-5_',
      '',
      'Picking the oldest bug.',
      '',
      '**Bash** `gh issue list`',
      '',
      'Input:',
      '',
      '```json',
      '{\n  "command": "gh issue list"\n}',
      '```',
      '',
      'Result:',
      '',
      '```',
      '#331 Totals are off by one cent',
      '```',
      '',
      '_Finished · 27 turns · 18m 0s_',
      '',
    ].join('\n'),
  );
  assert.deepEqual(hiddenSecrets, []);
});

test('leaves out the tool calls and the tokens when they are turned off', () => {
  const run = finishedRun();
  const transcript = transcriptOf([
    text('Picking the oldest bug.'),
    tool('Bash', { command: 'gh issue list' }, '#331'),
  ]);

  const { markdown } = buildRunExport(
    { run, transcript },
    { hasToolCalls: false, hasTokens: false },
  );

  assert.match(markdown, /Picking the oldest bug\./);
  assert.doesNotMatch(markdown, /Bash|gh issue list|Tokens/);
});

test('says the transcript is empty when no item is left to show', () => {
  const run = finishedRun();
  const transcript = transcriptOf([tool('Bash', { command: 'ls' }, '')]);

  const { markdown } = buildRunExport(
    { run, transcript },
    { hasToolCalls: false, hasTokens: true },
  );

  assert.match(markdown, /## Transcript\n\n_No transcript events\._\n$/);
});

test('hides keys, tokens and secret variables and counts them by kind', () => {
  const run = finishedRun({ resultText: `Used ${GITHUB_TOKEN} to open the pull request.` });
  const transcript = transcriptOf([
    tool(
      'Bash',
      { command: `ANTHROPIC_API_KEY=${ANTHROPIC_KEY} claude -p hi` },
      `DATABASE_PASSWORD=hunter2hunter2x9\ncurl -H "Authorization: Bearer abcdefghij0123456789xyz"\n${GITHUB_TOKEN}`,
    ),
    text(
      '-----BEGIN OPENSSH PRIVATE KEY-----\nb3BlbnNzaC1rZXktdjEAAAAA\n-----END OPENSSH PRIVATE KEY-----',
    ),
  ]);

  const { markdown, hiddenSecrets } = buildRunExport({ run, transcript }, ALL);

  for (const secret of [
    GITHUB_TOKEN,
    ANTHROPIC_KEY,
    'hunter2hunter2x9',
    'abcdefghij0123456789xyz',
    'b3BlbnNzaC1rZXktdjEAAAAA',
  ])
    assert.equal(markdown.includes(secret), false, secret);
  assert.match(markdown, /Used \[hidden GitHub token\] to open/);
  assert.match(markdown, /DATABASE_PASSWORD=\[hidden variable value\]/);
  assert.deepEqual(hiddenSecrets, [
    { label: 'GitHub token', count: 1 },
    { label: 'Anthropic API key', count: 1 },
    { label: 'variable value', count: 1 },
    { label: 'bearer token', count: 1 },
    { label: 'private key', count: 1 },
  ]);
  assert.equal(
    getHiddenSecretsLabel(hiddenSecrets),
    'Hid 5 secrets: GitHub token, Anthropic API key, variable value, bearer token, private key',
  );
});

test('keeps code that only names a secret, commit hashes and variables that point at others', () => {
  const kept = [
    'const MAX_TOKENS = getTokenLimit();',
    'GITHUB_TOKEN=$GH_TOKEN gh pr create',
    'TOKEN_USAGE_DAYS = 7',
    'commit 3f9c2a1b7e4d5c6a8b9f0e1d2c3b4a5f6e7d8c9b',
  ].join('\n');
  const run = finishedRun({ resultText: kept });

  const { markdown, hiddenSecrets } = buildRunExport({ run, transcript: transcriptOf([]) }, ALL);

  assert.match(markdown, new RegExp(kept.replaceAll(/[()$]/g, '\\$&')));
  assert.deepEqual(hiddenSecrets, []);
  assert.equal(
    getHiddenSecretsLabel(hiddenSecrets),
    'Checked for API keys and other secrets: none found',
  );
});

test('hides a secret before it cuts a long tool result or hook output, so no part of it is left', () => {
  const content = `${'.'.repeat(3990)}${GITHUB_TOKEN}${'.'.repeat(5000)}`;
  const transcript = transcriptOf([
    tool('Read', { file_path: 'notes.txt' }, content),
    {
      kind: 'hook',
      key: 'hook-before',
      command: 'gh auth status',
      exitCode: 0,
      output: content,
      phase: 'before',
    },
  ]);

  const { markdown, hiddenSecrets } = buildRunExport({ run: finishedRun(), transcript }, ALL);

  assert.doesNotMatch(markdown, /ghp_/);
  assert.equal(markdown.match(/\n… 5,\d{3} more characters\n```/g)?.length, 2);
  assert.deepEqual(hiddenSecrets, [{ label: 'GitHub token', count: 1 }]);
});

test('fences a result that holds backticks with a longer fence, and closes a fence that agent text left open', () => {
  const transcript = transcriptOf([
    tool('Read', { file_path: 'README.md' }, '```bash\npnpm build\n```'),
    text('Here is the diff:\n\n```diff\n- one\n+ two'),
    text('After the open fence.'),
  ]);

  const { markdown } = buildRunExport({ run: finishedRun(), transcript }, ALL);

  assert.match(markdown, /Result:\n\n````\n```bash\npnpm build\n```\n````/);
  assert.match(markdown, /\+ two\n```\n\nAfter the open fence\./);
});

test('copies the result alone, with its secrets hidden, and nothing for a run without one', () => {
  assert.deepEqual(buildRunResultExport(finishedRun({ resultText: `Key: ${ANTHROPIC_KEY}` })), {
    markdown: 'Key: [hidden Anthropic API key]',
    sections: ['Key: [hidden Anthropic API key]'],
    hiddenSecrets: [{ label: 'Anthropic API key', count: 1 }],
  });
  assert.equal(buildRunResultExport(finishedRun({ resultText: null })), null);
});
