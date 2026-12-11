import { isMatching, match } from 'ts-pattern';

import { parseJson } from 'utils/json';
import { toApiError, type ApiError } from 'utils/response';

import type { AgentName } from '../agent/types';
import type { RoutineName } from '../routine/ids';
import type { MessageItem, MessageTiming, TranscriptItem } from '../transcript/types';
import { RUN_ROUTES } from './routes';
import { checkIsRunActive } from './status';
import type { RunMessage, RunRecord } from './types';

export interface RunMessageFacts {
  routine: RoutineName;
  run: Pick<RunRecord, 'agent' | 'status' | 'replyPid' | 'resumeCommand'>;
  checkIsRoutineRunning: () => boolean;
}

interface QueuedRunMessage {
  delivery: 'queue';
  text: string;
  timing: MessageTiming;
}

interface ReplyRunMessage {
  delivery: 'reply';
  text: string;
}

export type RunMessagePlan = QueuedRunMessage | ReplyRunMessage;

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

export function getNoSessionError(agent: AgentName): ApiError {
  return toApiError(409, `This ${agent} run has no session to continue`);
}

export function decideRunMessage(body: string, facts: RunMessageFacts): ApiError | RunMessagePlan {
  const message = RUN_ROUTES.sendRunMessage.body.safeParse(parseJson(body));
  if (!message.success) return toApiError(400, 'The message needs text');
  const { run } = facts;
  if (checkIsRunActive(run)) {
    const timing = getActiveRunMessageTiming(run.agent, message.data.timing);
    if (timing === null) return getNoSessionError(run.agent);
    return { delivery: 'queue', text: message.data.text, timing };
  }
  if (!checkCanContinueRun(run)) return getNoSessionError(run.agent);
  if (facts.checkIsRoutineRunning()) {
    return toApiError(409, `${facts.routine} is running, send the message once it is done`);
  }
  return { delivery: 'reply', text: message.data.text };
}

export interface SentMessage {
  item: MessageItem;
  earlierCount: number;
}

function countDashboardMessages(items: TranscriptItem[], text: string): number {
  return items.filter(item => isMatching({ kind: 'message', source: 'dashboard', text }, item))
    .length;
}

export function buildSentMessage(
  run: Pick<RunRecord, 'status' | 'replyPid'>,
  { text, timing }: RunMessage,
  items: TranscriptItem[],
): SentMessage {
  const isQueued = checkIsRunActive(run);
  const trimmedText = text.trim();
  return {
    item: {
      kind: 'message',
      key: 'sent',
      text: trimmedText,
      source: 'dashboard',
      timing: isQueued ? timing : 'after_run',
      isQueued,
    },
    earlierCount: countDashboardMessages(items, trimmedText),
  };
}

export function checkHasSentMessageArrived(
  items: TranscriptItem[],
  { item, earlierCount }: SentMessage,
): boolean {
  return countDashboardMessages(items, item.text) > earlierCount;
}
