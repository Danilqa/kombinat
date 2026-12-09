import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';

import { createApi } from 'utils/api';

import { routineNameSchema } from './ids';
import { startRoutineRun, startRoutineRunWithPrompt } from './requests';

const ROUTINE = routineNameSchema.parse('pr-review');

function makeApi(t: TestContext, answer: unknown) {
  t.mock.method(globalThis, 'fetch', () => Promise.resolve(Response.json(answer, { status: 202 })));
  return createApi({ baseUrl: 'http://daemon.test' });
}

test('a run starts on a daemon that answers without the id of the run, as older ones do', async t => {
  const api = makeApi(t, { ok: true });
  await startRoutineRun(api, ROUTINE);
  await assert.rejects(startRoutineRunWithPrompt(api, ROUTINE, 'Review the newest one.'));
});

test('a run with its own prompt gives the id of the run the daemon started', async t => {
  const api = makeApi(t, { ok: true, runId: 'hammer-1215-03122026' });
  await startRoutineRun(api, ROUTINE);
  assert.equal(
    await startRoutineRunWithPrompt(api, ROUTINE, 'Review the newest one.'),
    'hammer-1215-03122026',
  );
});
