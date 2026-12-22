import { isMatching, match } from 'ts-pattern';
import { getUsageLimitLabel } from 'domains/agent/plan-usage';

import { getBlockedLabel } from 'domains/run/blocked-actions';
import { getMetricsLabel } from 'domains/run/metrics';
import { checkIsWaitingForSlot, getRunDurationMs, getTriggerLabel } from 'domains/run/status';
import { formatTokens, getTokenTotal } from 'domains/run/tokens';
import type { BlockedAction, RunRecord, RunWorktree } from 'domains/run/types';
import { getWorktreeBaseStep, getWorktreeChangesLabel } from 'domains/run/worktree';
import type { RunRetry } from 'domains/transcript/types';
import { toPreview } from 'domains/transcript/utils';
import { formatDuration } from 'utils/date-time';

import { toContent } from '../../page-content';
import type { ContentLine } from '../../page-content';
import { detailRows, timeValue } from '../../terminal/detail-rows';
import type { DetailPair } from '../../terminal/detail-rows';
import { renderMarkdown } from '../../terminal/markdown';
import { sectionTitle } from '../../terminal/section-title';
import { S, sanitize, text, wrapLine } from '../../terminal/text';
import type { Line } from '../../terminal/text';
import { statusBadge } from './run-status';

function getBlockedHint(worktree: RunWorktree | null): string {
  const hint = 'add the rules to permissions.allow in .claude/settings.json';
  if (worktree === null) return hint;
  const { verb, branch } = getWorktreeBaseStep(worktree);
  return `${hint} and ${verb} the change${branch === null ? '' : ` to ${branch}`}`;
}

function blockedLines(
  actions: BlockedAction[],
  worktree: RunWorktree | null,
  width: number,
): Line[] {
  return [
    [],
    ...wrapLine(sectionTitle('Blocked', getBlockedHint(worktree)), width, 2),
    ...actions.flatMap(action => [
      ...wrapLine(
        [text('▌ ', S.yellow), text(`${action.tool}  `, S.dim), text(sanitize(action.preview))],
        width,
        2,
      ),
      ...action.rules.flatMap(rule => wrapLine([text('  '), text(rule, S.yellow)], width, 2)),
    ]),
  ];
}

function worktreePairs(worktree: RunWorktree): DetailPair[] {
  const { changes } = worktree;
  return [
    {
      label: 'branch',
      value: [text(worktree.branch, S.cyan), text(`  from ${worktree.base}`, S.dim)],
      isWide: true,
    },
    {
      label: 'worktree',
      value: match(worktree.state)
        .with('present', () => [text(worktree.path)])
        .with('removed', () => [text('removed, the branch stays', S.dim)])
        .with('discarded', () => [text('nothing changed, removed with its branch', S.dim)])
        .exhaustive(),
      isWide: true,
    },
    ...(changes === null || isMatching({ state: 'discarded' }, worktree)
      ? []
      : [
          {
            label: 'changes',
            value: [
              text(getWorktreeChangesLabel(changes)),
              ...(changes.added + changes.removed === 0
                ? []
                : [text(`  +${changes.added}`, S.green), text(` −${changes.removed}`, S.red)]),
            ],
            isWide: true,
          },
        ]),
  ];
}

function retryPairs(run: RunRecord, retry: RunRetry, now: number): DetailPair[] {
  const attempt = text(`${retry.attempt} of ${retry.attempts}`);
  if (!isMatching({ status: 'retrying' }, run)) return [{ label: 'attempt', value: [attempt] }];
  const next = retry.continuesSession ? 'continues the session' : 'starts over';
  return [
    {
      label: 'attempt',
      value: checkIsWaitingForSlot(retry, now)
        ? [attempt, text(`  ${next} once another run finishes`, S.dim)]
        : [attempt, text(`  ${next} `, S.dim), ...timeValue(retry.continuesAt, now)],
      isWide: true,
    },
    {
      label: 'error',
      value: [text(sanitize(toPreview(retry.error)), S.red)],
      isWide: true,
    },
  ];
}

// Claude finds a session by its folder, so a worktree that is gone comes back first, as it does for a reply.
function getResumeFolderCommand(worktree: RunWorktree | null, cwd: string | null): string | null {
  if (worktree === null) return cwd === null ? null : `cd ${cwd}`;
  const restore = `cd ${worktree.checkout} && git worktree prune && git worktree add`;
  return match(worktree.state)
    .with('present', () => `cd ${worktree.cwd}`)
    .with('removed', () => `${restore} ${worktree.path} ${worktree.branch} && cd ${worktree.cwd}`)
    .with(
      'discarded',
      () =>
        `${restore} -b ${worktree.branch} ${worktree.path} ${worktree.baseCommit} && cd ${worktree.cwd}`,
    )
    .exhaustive();
}

function statusValue(run: RunRecord, now: number): Line {
  return [
    ...statusBadge(run.status, now),
    ...(run.blockedActions.length === 0
      ? []
      : [text(`  ${getBlockedLabel(run.blockedActions.length)}`, S.yellow)]),
  ];
}

function usageLimitPairs(run: RunRecord, now: number): DetailPair[] {
  if (run.usageLimit === null) return [];
  return [
    {
      label: 'continues',
      value: checkIsWaitingForSlot(run.usageLimit, now)
        ? [
            text('once another run finishes'),
            text(`  the ${getUsageLimitLabel(run.usageLimit.limit)} has reset`, S.dim),
          ]
        : [
            ...timeValue(run.usageLimit.continuesAt, now),
            text(`  after the ${getUsageLimitLabel(run.usageLimit.limit)}`, S.dim),
          ],
      isWide: true,
    },
  ];
}

function resumePairs(run: RunRecord, cwd: string | null): DetailPair[] {
  if (run.resumeCommand === null) return [];
  const resumeFolder = getResumeFolderCommand(run.worktree, cwd);
  return [
    {
      label: 'resume',
      value: [
        text(`${resumeFolder === null ? '' : `${resumeFolder} && `}${run.resumeCommand}`, S.cyan),
      ],
      isWide: true,
    },
  ];
}

function errorLines(error: string, width: number): Line[] {
  return [
    [],
    ...sanitize(error)
      .split('\n')
      .flatMap(errorLine => wrapLine([text('▌ ', S.red), text(errorLine, S.red)], width, 2)),
  ];
}

function usagePairs(run: RunRecord, now: number): DetailPair[] {
  return [
    { label: 'duration', value: [text(formatDuration(getRunDurationMs(run, now)), S.magenta)] },
    { label: 'turns', value: [text(String(run.numTurns ?? '-'))] },
    {
      label: 'tokens',
      value: [text(run.tokens === null ? '-' : formatTokens(getTokenTotal(run.tokens)))],
    },
    ...(run.metrics === null
      ? []
      : [{ label: 'metrics', value: [text(getMetricsLabel(run.metrics))], isWide: true }]),
  ];
}

function outputLines(run: RunRecord, width: number): Line[] {
  const lines: Line[] = [];
  if (run.error) lines.push(...errorLines(run.error, width));
  if (run.blockedActions.length > 0)
    lines.push(...blockedLines(run.blockedActions, run.worktree, width));
  if (run.resultText)
    lines.push([], sectionTitle('Result'), ...renderMarkdown(run.resultText, width));
  return lines;
}

export function runHeaderLines(
  run: RunRecord,
  cwd: string | null,
  width: number,
  now: number,
): ContentLine[] {
  const pairs: DetailPair[] = [
    { label: 'status', value: statusValue(run, now) },
    ...usageLimitPairs(run, now),
    ...(run.retry === null ? [] : retryPairs(run, run.retry, now)),
    { label: 'trigger', value: [text(getTriggerLabel(run.trigger))] },
    ...(run.scheduledFor
      ? [{ label: 'scheduled', value: timeValue(run.scheduledFor, now), isWide: true }]
      : []),
    { label: 'started', value: timeValue(run.startedAt, now) },
    { label: 'ended', value: timeValue(run.endedAt, now) },
    ...usagePairs(run, now),
    { label: 'agent', value: [text(run.agent, S.cyan)] },
    { label: 'model', value: [text(run.model ?? '-', S.blue)] },
    { label: 'exit code', value: [text(String(run.exitCode ?? '-'))] },
    { label: 'session', value: [text(run.sessionId ?? '-')], isWide: true },
    ...resumePairs(run, cwd),
    ...(run.worktree === null ? [] : worktreePairs(run.worktree)),
    { label: 'log', value: [text(run.logFile, S.dim)], isWide: true },
  ];
  return toContent([
    [text(run.id, S.boldMagenta), text(`  ${run.routine}`, S.cyan)],
    [],
    ...detailRows(pairs, width),
    ...outputLines(run, width),
  ]);
}
