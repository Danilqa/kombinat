import fs from 'node:fs';
import path from 'node:path';
import { setTimeout } from 'node:timers/promises';

import { randomUUID } from 'node:crypto';

import { sessionIdSchema } from 'domains/agent/ids';
import type { AgentName, PlanUsage } from 'domains/agent/types';
import { approvalsFileSchema } from 'domains/approval/schemas';
import type { ApprovalRecord } from 'domains/approval/types';
import { daemonStatusSchema } from 'domains/daemon/schemas';
import type { InboxState } from 'domains/inbox/types';
import { routineNameSchema } from 'domains/routine/ids';
import type { MemoryChange } from 'domains/routine/types';
import { makeRunRecord } from 'domains/run/mocks';
import { createRunId } from 'domains/run/run-id';
import { queuedRunsFileSchema, runRecordSchema } from 'domains/run/schemas';
import { checkIsRunActive, checkIsRunAtWork } from 'domains/run/status';
import type { RunRecord, RunWorktree } from 'domains/run/types';
import type { SchedulerState, SkipReason } from 'domains/scheduler/types';

import { createWorktree, inspectWorktree } from './git';
import type { WorktreeFile, WorktreeOnDisk } from './git';
import { minutesAgo } from './time';

interface RoutineFile {
  name: string;
  description?: string;
  group?: string;
  schedule?: string;
  agent?: AgentName;
  account?: string;
  model?: string;
  fallbackModel?: string;
  effort?: string;
  permissionMode?: string;
  command?: string;
  enabled?: boolean;
  webhook?: boolean;
  webhookGate?: string;
  poll?: string;
  pollMinutes?: number;
  check?: string;
  timeoutMinutes?: number;
  runs?: number;
  maxParallel?: number;
  worktree?: boolean;
  maxBudgetUsd?: number;
  maxBudgetTokens?: number | string;
  memory?: boolean;
  metrics?: string;
  startsAfter?: string;
  startsWhen?: string;
  approval?: boolean;
  prompt?: string;
}

interface RunFile extends Partial<Omit<RunRecord, 'routine' | 'sessionId' | 'logFile'>> {
  routine: string;
  sessionId?: string;
  events?: unknown[];
}

interface ApprovalFile extends Partial<Omit<ApprovalRecord, 'nextRoutine' | 'reviewedRun'>> {
  nextRoutine: string;
  reviewedRun: Pick<RunRecord, 'routine' | 'id'>;
}

interface QueuedWebhookFile {
  routine: string;
  payload: string;
  minutesAgo: number;
}

export interface Kombinat {
  addRoutine: (routine: RoutineFile) => void;
  addRun: (run: RunFile) => RunRecord;
  addSkip: (routine: string, reason: SkipReason, checkOutput?: string) => void;
  addQueuedWebhook: (webhook: QueuedWebhookFile) => void;
  addApproval: (approval: ApprovalFile) => ApprovalRecord;
  addMemory: (routine: string, text: string, change: MemoryChange) => void;
  readMemory: (routine: string) => string | null;
  addWorktree: (worktree: WorktreeFile) => RunWorktree;
  inspectWorktree: (worktree: RunWorktree) => WorktreeOnDisk;
  lookAtInbox: (at: string) => void;
  stallScheduler: () => void;
  // The plan usage of an account's latest Claude run, null for the primary login.
  addPlanUsage: (account: string | null, usage: PlanUsage) => void;
  // Until the runs and replies that the daemon started have ended, the ones that have no record
  // yet too. The runs of addRun do not count, and neither do queued runs, which nothing starts
  // without the scheduler.
  waitForStartedRuns: () => Promise<void>;
}

const STARTED_RUNS_TIMEOUT_MS = 30_000;
const STARTED_RUNS_POLL_MS = 50;

function listRunRecordFiles(runsDir: string): string[] {
  return fs
    .readdirSync(runsDir, { recursive: true, encoding: 'utf8' })
    .filter(file => file.endsWith('.json'))
    .map(file => path.join(runsDir, file));
}

// The daemon reads a folder again only once its time changes, which a write in place leaves as it is.
function writeStateFile(file: string, value: unknown) {
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value));
  fs.renameSync(tmp, file);
}

function readRunRecord(file: string): RunRecord | null {
  try {
    return runRecordSchema.parse(JSON.parse(fs.readFileSync(file, 'utf8')));
  } catch {
    // The daemon is writing the record, or the test removed it.
    return null;
  }
}

function toRoutineSource({ prompt = 'Do the routine.', ...settings }: RoutineFile, cwd: string) {
  const lines = Object.entries({ schedule: 'manual', cwd, ...settings }).map(
    ([key, value]) => `${key}: ${String(value)}`,
  );
  return `---\n${lines.join('\n')}\n---\n\n${prompt}\n`;
}

// Folders stay, so the daemon keeps watching them: on Linux a folder removed and made again
// at once stays watched on its old, deleted inode.
function removeFiles(dir: string) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) removeFiles(file);
    else fs.rmSync(file);
  }
}

async function countRunsAtWork(daemonUrl: string): Promise<number> {
  const response = await fetch(`${daemonUrl}/api/status`);
  return daemonStatusSchema.parse(await response.json()).running;
}

export function createKombinat(root: string, daemonUrl: string): Kombinat {
  const routinesDir = path.join(root, 'routines');
  const stateDir = path.join(root, 'state');
  fs.mkdirSync(routinesDir, { recursive: true });
  fs.mkdirSync(path.join(stateDir, 'runs'), { recursive: true });
  for (const dir of [routinesDir, stateDir]) removeFiles(dir);

  const addedRunFiles = new Set<string>();
  const checkHasStartedRuns = async () => {
    let addedRunsAtWork = 0;
    for (const file of listRunRecordFiles(path.join(stateDir, 'runs'))) {
      const record = readRunRecord(file);
      if (record === null || record.replyPid !== null) return true;
      if (!checkIsRunActive(record)) continue;
      if (!addedRunFiles.has(file)) return true;
      if (checkIsRunAtWork(record)) addedRunsAtWork += 1;
    }
    // The daemon alone knows of a run until its process writes the record.
    return (await countRunsAtWork(daemonUrl)) > addedRunsAtWork;
  };

  const now = new Date().toISOString();
  const scheduler: SchedulerState = { startedAt: now, lastTickAt: now, routines: {} };
  const saveScheduler = () =>
    fs.writeFileSync(path.join(stateDir, 'scheduler.json'), JSON.stringify(scheduler));
  saveScheduler();

  const approvals: ApprovalRecord[] = [];

  return {
    addRoutine: routine => {
      fs.writeFileSync(
        path.join(routinesDir, `${routine.name}.md`),
        toRoutineSource(routine, root),
      );
    },
    addRun: ({ events = [], routine, sessionId, ...run }) => {
      const startedAt = run.startedAt ?? minutesAgo(60);
      const runsDir = path.join(stateDir, 'runs', routine);
      const id =
        run.id ??
        createRunId(new Date(startedAt), candidate =>
          fs.existsSync(path.join(runsDir, `${candidate}.json`)),
        );
      const record = makeRunRecord({
        status: 'succeeded',
        trigger: 'schedule',
        endedAt: new Date(new Date(startedAt).getTime() + 5 * 60_000).toISOString(),
        exitCode: 0,
        ...run,
        id,
        routine: routineNameSchema.parse(routine),
        sessionId: sessionId === undefined ? null : sessionIdSchema.parse(sessionId),
        startedAt,
        logFile: path.join(runsDir, `${id}.jsonl`),
      });
      const recordFile = path.join(runsDir, `${id}.json`);
      fs.mkdirSync(runsDir, { recursive: true });
      fs.writeFileSync(record.logFile, events.map(event => `${JSON.stringify(event)}\n`).join(''));
      writeStateFile(recordFile, record);
      addedRunFiles.add(recordFile);
      return record;
    },
    addSkip: (routine, reason, checkOutput) => {
      const entry = (scheduler.routines[routineNameSchema.parse(routine)] ??= {
        lastScheduledFor: null,
        skips: [],
        chainedAfter: null,
      });
      entry.skips.push({
        at: minutesAgo(30),
        scheduledFor: minutesAgo(30),
        reason,
        checkOutput: checkOutput ?? null,
      });
      saveScheduler();
    },
    addQueuedWebhook: ({ routine, payload, minutesAgo: minutes }) => {
      const queuedAt = new Date(minutesAgo(minutes));
      const file = path.join(stateDir, 'queued-runs.json');
      const { runs } = fs.existsSync(file)
        ? queuedRunsFileSchema.parse(JSON.parse(fs.readFileSync(file, 'utf8')))
        : { runs: [] };
      const id = createRunId(queuedAt, candidate => runs.some(run => run.id === candidate));
      const runDir = path.join(stateDir, 'runs', routine);
      fs.mkdirSync(runDir, { recursive: true });
      if (payload !== '') fs.writeFileSync(path.join(runDir, `${id}.payload`), payload);
      runs.push({
        routine: routineNameSchema.parse(routine),
        id,
        trigger: 'webhook',
        scheduledFor: null,
        maxParallel: 1,
        queuedAt: queuedAt.toISOString(),
        startedAfter: null,
        flowRun: null,
        conversation: null,
      });
      fs.writeFileSync(file, JSON.stringify({ runs }));
    },
    addApproval: ({ nextRoutine, reviewedRun, ...approval }) => {
      const [record] = approvalsFileSchema.parse({
        approvals: [
          {
            id: randomUUID(),
            requestedAt: minutesAgo(10),
            status: 'waiting',
            feedback: [],
            note: null,
            decidedAt: null,
            result: null,
            startedRunId: null,
            ...approval,
            nextRoutine,
            reviewedRun: { routine: reviewedRun.routine, id: reviewedRun.id },
          },
        ],
      }).approvals;
      if (record === undefined) throw new Error('The approval did not parse');
      approvals.push(record);
      fs.writeFileSync(path.join(stateDir, 'approvals.json'), JSON.stringify({ approvals }));
      return record;
    },
    addMemory: (routine, text, change) => {
      const memoryDir = path.join(stateDir, 'memory');
      fs.mkdirSync(memoryDir, { recursive: true });
      const file = path.join(memoryDir, `${routine}.md`);
      fs.writeFileSync(file, `${text}\n`);
      // A file newer than its change counts as edited by hand.
      fs.utimesSync(file, new Date(change.at), new Date(change.at));
      fs.writeFileSync(path.join(memoryDir, `${routine}.json`), JSON.stringify(change));
    },
    readMemory: routine => {
      const file = path.join(stateDir, 'memory', `${routine}.md`);
      return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
    },
    addWorktree: worktree => createWorktree(root, worktree),
    inspectWorktree,
    lookAtInbox: at => {
      const inbox: InboxState = { since: at, readRuns: [] };
      fs.writeFileSync(path.join(stateDir, 'inbox.json'), JSON.stringify(inbox));
    },
    stallScheduler: () => {
      scheduler.lastTickAt = minutesAgo(10);
      saveScheduler();
    },
    addPlanUsage: (account, usage) => {
      const dir = path.join(stateDir, 'plan-usage');
      fs.mkdirSync(dir, { recursive: true });
      const file = account === null ? 'claude.json' : `claude.${account}.json`;
      fs.writeFileSync(path.join(dir, file), JSON.stringify(usage));
    },
    waitForStartedRuns: async () => {
      const deadline = Date.now() + STARTED_RUNS_TIMEOUT_MS;
      while ((await checkHasStartedRuns()) && Date.now() < deadline) {
        await setTimeout(STARTED_RUNS_POLL_MS);
      }
    },
  };
}
