import crypto from 'node:crypto';

import { approvalIdSchema } from 'domains/approval/ids';
import {
  addApprovalRequest,
  checkIsWaitingToStart,
  keepLiveApprovals,
  markApprovalStarted,
} from 'domains/approval/records';
import type { ApprovalRecord } from 'domains/approval/types';
import type { RoutineName } from 'domains/routine/ids';
import { toChainedRunLinks } from 'domains/run/run-key';
import type { RunKey } from 'domains/run/types';

import { readApprovals, writeApprovals } from '../approval/storage';
import type { Routine } from '../routine/types';
import { startDetachedRuns } from '../run/launcher';
import { appendApprovedRun } from '../run/payload';
import { readRunRecord } from '../run/storage';

export interface RequestedApproval {
  nextRoutine: RoutineName;
  reviewedRun: RunKey;
}

interface ApprovalSync {
  routines: Routine[];
  requests: RequestedApproval[];
  runningNames: Set<RoutineName>;
  freeSlots: number;
  now: Date;
}

interface ApprovedStarts {
  started: RoutineName[];
  skipped: string[];
}

function addRequests(
  records: ApprovalRecord[],
  requests: RequestedApproval[],
  now: Date,
): ApprovalRecord[] {
  return requests.reduce(
    (all, request) =>
      addApprovalRequest(all, {
        ...request,
        id: approvalIdSchema.parse(crypto.randomUUID()),
        requestedAt: now.toISOString(),
      }),
    records,
  );
}

export function syncApprovals({
  routines,
  requests,
  runningNames,
  freeSlots,
  now,
}: ApprovalSync): ApprovedStarts {
  const stored = readApprovals();
  let records = keepLiveApprovals(
    addRequests(stored, requests, now),
    routines,
    run => readRunRecord(run.routine, run.id) !== null,
  );
  const started: RoutineName[] = [];
  const skipped: string[] = [];
  for (const record of records.filter(checkIsWaitingToStart)) {
    const routine = routines.find(candidate => candidate.name === record.nextRoutine);
    if (routine === undefined || !routine.enabled || runningNames.has(routine.name)) continue;
    if (started.length >= freeSlots) {
      skipped.push(`${routine.name} (concurrency limit, will retry)`);
      continue;
    }
    const reviewedRun = readRunRecord(record.reviewedRun.routine, record.reviewedRun.id) ?? {
      ...record.reviewedRun,
      flowRun: null,
    };
    const startedRunId = startDetachedRuns(
      routine.name,
      { trigger: 'chain', ...toChainedRunLinks(reviewedRun) },
      {
        count: routine.runs,
        maxParallel: routine.maxParallel,
        prompt: appendApprovedRun(routine.prompt, record),
      },
    );
    records = markApprovalStarted(records, record.id, startedRunId);
    runningNames.add(routine.name);
    started.push(routine.name);
  }
  if (JSON.stringify(records) !== JSON.stringify(stored)) writeApprovals(records);
  return { started, skipped };
}
