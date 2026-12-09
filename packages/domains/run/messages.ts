import { match } from 'ts-pattern';

import type { AgentName } from '../agent/types';
import type { MessageTiming } from '../transcript/types';
import { checkIsRunActive } from './status';
import type { RunRecord } from './types';

// Only an agent that resumes sessions gives a run a resume command, and it needs the session.
export function checkCanContinueRun(run: Pick<RunRecord, 'resumeCommand'>): boolean {
  return run.resumeCommand !== null;
}

// Claude takes messages on its input as it works. Codex reads its prompt once, so a message waits for
// the run to end, and a command has no session to continue.
export function getActiveRunMessageTiming(
  agent: AgentName,
  requested: MessageTiming,
): MessageTiming | null {
  return match(agent)
    .with('claude', () => requested)
    .with('codex', (): MessageTiming => 'after_run')
    .with('command', () => null)
    .exhaustive();
}

// An active run has no session yet until its agent starts, but it takes messages all the same.
export function checkCanMessageRun(
  run: Pick<RunRecord, 'agent' | 'status' | 'replyPid' | 'resumeCommand'>,
): boolean {
  return checkIsRunActive(run)
    ? getActiveRunMessageTiming(run.agent, 'while_working') !== null
    : checkCanContinueRun(run);
}
