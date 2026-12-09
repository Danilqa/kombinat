import assert from 'node:assert/strict';
import { test } from 'node:test';

import { accountNameSchema } from './ids';
import { checkCanKeepMemory, checkHasAccount, getAccountLabel, listAccounts } from './utils';

test('the accounts routines run on come once each, the primary login first and the rest by name', () => {
  const work = accountNameSchema.parse('work');
  const personal = accountNameSchema.parse('personal');
  assert.deepEqual(
    listAccounts([
      { agent: 'claude', account: work },
      { agent: 'codex', account: personal },
      { agent: 'claude', account: null },
      { agent: 'codex', account: work },
    ]),
    [null, personal, work],
  );
  assert.deepEqual(listAccounts([{ agent: 'command', account: null }]), []);
});

test('Claude and Codex keep memory and sign in to an account, and a command does neither', () => {
  assert.deepEqual(
    (['claude', 'codex', 'command'] as const).map(agent => [
      checkCanKeepMemory(agent),
      checkHasAccount(agent),
    ]),
    [
      [true, true],
      [true, true],
      [false, false],
    ],
  );
});

test("the machine's own login reads as primary and any other by its name", () => {
  assert.equal(getAccountLabel(null), 'primary');
  assert.equal(getAccountLabel(accountNameSchema.parse('work')), 'work');
});
