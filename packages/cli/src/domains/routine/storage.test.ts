import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { loadRoutines } from './storage';

function makeRoutinesDir(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kombinat-routines-'));
  for (const [name, source] of Object.entries(files)) {
    fs.writeFileSync(path.join(dir, name), source);
  }
  return dir;
}

const routineFile = (name: string, frontmatter = ''): string =>
  `---\nname: ${name}\ncwd: /tmp\n${frontmatter}\n---\nHello`;

test('routines get the after hook of defaults.yaml in their folder unless they set their own', () => {
  const dir = makeRoutinesDir({
    'defaults.yaml': 'after: slack-run-failed.py C0CMBGZG4P7\n',
    'plain.md': routineFile('plain'),
    'own.md': routineFile('own', 'after: own.sh'),
    'quiet.md': routineFile('quiet', 'after: false'),
  });
  assert.deepEqual(
    loadRoutines(dir).map(({ name, after }) => [name, after]),
    [
      ['own', 'own.sh'],
      ['plain', 'slack-run-failed.py C0CMBGZG4P7'],
      ['quiet', null],
    ],
  );
});

test('without defaults.yaml routines have only their own after hook', () => {
  const dir = makeRoutinesDir({ 'plain.md': routineFile('plain') });
  assert.equal(loadRoutines(dir)[0]?.after, null);
});

test('a broken defaults.yaml fails the loading, as a broken routine file does', () => {
  const dir = makeRoutinesDir({
    'defaults.yaml': 'slack-run-failed.py\n',
    'plain.md': routineFile('plain'),
  });
  assert.throws(
    () => loadRoutines(dir),
    new RegExp(`${path.join(dir, 'defaults.yaml')}: line "slack-run-failed.py" must look like`),
  );
});
