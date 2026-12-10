import path from 'node:path';

import { approvalsFileSchema } from 'domains/approval/schemas';
import type { ApprovalRecord } from 'domains/approval/types';

import { config } from '../../config';
import { readJsonFile, writeJsonFile } from '../../utils/json';

export const APPROVALS_FILE = 'approvals.json';

const approvalsFile = () => path.join(config.stateDir, APPROVALS_FILE);

export function readApprovals(): ApprovalRecord[] {
  return readJsonFile(approvalsFile(), approvalsFileSchema)?.approvals ?? [];
}

export function writeApprovals(approvals: ApprovalRecord[]): void {
  writeJsonFile(approvalsFile(), { approvals });
}
