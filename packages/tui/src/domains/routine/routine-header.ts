import { getChainConditionLabel, listNextRoutines } from 'domains/routine/chain';
import type { RoutineName } from 'domains/routine/ids';
import type { ChainCondition, RoutineDetail, RoutineSummary } from 'domains/routine/types';
import {
  getBudgetLabel,
  getQueuedRunsLabel,
  getRetriesLabel,
  getRunCountLabel,
} from 'domains/routine/utils';
import { getMetricLabel } from 'domains/run/metrics';
import { formatTokens, getTokenTotal } from 'domains/run/tokens';
import type { TokenUsage } from 'domains/run/types';
import { getSkipReasonLabel } from 'domains/scheduler/utils';
import { getPollIntervalLabel } from 'domains/webhook/utils';
import { formatDayTime, formatRelativeCompact } from 'utils/date-time';
import { formatCount, formatShare } from 'utils/number-format';

import { detailRows, timeValue } from '../../terminal/detail-rows';
import type { DetailPair } from '../../terminal/detail-rows';
import { S, sanitize, text, wrapLine } from '../../terminal/text';
import type { Line } from '../../terminal/text';
import { spinner, statusBadge } from '../run/run-status';
import { formatQueueLabel } from '../webhook/queue-table';

function tokenUsageValue(usage: TokenUsage): Line {
  return [
    text(formatTokens(getTokenTotal(usage.counts)), S.magenta),
    text(
      ` in 7 days · ${formatCount(usage.runs, 'run')} · ${formatShare(usage.share)} of all routines`,
      S.dim,
    ),
  ];
}

function chainValue(name: RoutineName, condition: ChainCondition, hasApproval: boolean): Line {
  return [
    text(name, S.cyan),
    text(`, ${getChainConditionLabel(condition, 'it', hasApproval)}`, S.dim),
  ];
}

function chainPairs(routine: RoutineSummary, detail: RoutineDetail | undefined): DetailPair[] {
  const { startsAfter, startsWhen, approval } = routine;
  const nextRoutines = listNextRoutines(detail?.chain ?? [], routine.name).flatMap(link =>
    link.startsWhen !== null
      ? [
          {
            label: 'then',
            value: chainValue(link.name, link.startsWhen, link.approval),
            isWide: true,
          },
        ]
      : [],
  );
  return [
    ...(startsAfter === null || startsWhen === null
      ? []
      : [{ label: 'after', value: chainValue(startsAfter, startsWhen, approval), isWide: true }]),
    ...nextRoutines,
  ];
}

export function routineHeaderLines(
  summary: RoutineSummary,
  detail: RoutineDetail | undefined,
  width: number,
  now: number,
): Line[] {
  const routine = detail ?? summary;
  const dot = text(' · ', S.dim);
  const chips: Line = [
    text(routine.scheduleHuman, S.boldYellow),
    ...(routine.schedule ? [dot, text(routine.schedule, S.yellow)] : []),
    dot,
    text(routine.agent, S.boldCyan),
    ...[
      routine.model === null ? null : text(routine.model, S.blue),
      routine.effort === null ? null : text(`effort ${routine.effort}`),
      routine.permissionMode === null ? null : text(`permission ${routine.permissionMode}`),
    ].flatMap(chip => (chip === null ? [] : [dot, chip])),
    dot,
    routine.enabled ? text('● enabled', S.green) : text('○ disabled', S.dim),
  ];
  const lastRun = routine.lastRun;
  const pairs: DetailPair[] = [
    ...(routine.account === null
      ? []
      : [{ label: 'account', value: [text(routine.account, S.cyan)], isWide: true }]),
    ...(routine.group === null
      ? []
      : [{ label: 'group', value: [text(routine.group)], isWide: true }]),
    { label: 'cwd', value: [text(routine.cwd)], isWide: true },
    ...(routine.worktree
      ? [{ label: 'worktree', value: [text('each run gets its own')], isWide: true }]
      : []),
    ...(routine.command === null
      ? []
      : [{ label: 'command', value: [text(routine.command, S.cyan)], isWide: true }]),
    { label: 'file', value: [text(routine.file)], isWide: true },
    ...(routine.check === null
      ? []
      : [{ label: 'check', value: [text(routine.check, S.cyan)], isWide: true }]),
    ...(routine.metrics.length === 0
      ? []
      : [
          {
            label: 'metrics',
            value: [text(routine.metrics.map(getMetricLabel).join(', '))],
            isWide: true,
          },
        ]),
    ...(routine.poll === null || routine.pollMinutes === null
      ? []
      : [
          {
            label: 'poll',
            value: [
              text(routine.poll, S.cyan),
              text(` · ${getPollIntervalLabel(routine.pollMinutes).toLowerCase()}`, S.dim),
            ],
            isWide: true,
          },
        ]),
    { label: 'next run', value: timeValue(routine.nextRunAt, now), isWide: true },
    ...chainPairs(routine, detail),
    ...(detail === undefined || detail.oneTimeRuns.length === 0
      ? []
      : [
          {
            label: 'run once',
            value: [text(detail.oneTimeRuns.map(({ at }) => formatDayTime(at)).join(' · '))],
            isWide: true,
          },
        ]),
    {
      label: 'last run',
      value: lastRun
        ? [
            ...statusBadge(lastRun.status, now),
            text(` · ${formatRelativeCompact(lastRun.startedAt, now)}`, S.cyan),
          ]
        : [text('never', S.dim)],
      isWide: true,
    },
    ...(routine.lastSkip
      ? [
          {
            label: 'last skip',
            value: [
              text(formatRelativeCompact(routine.lastSkip.at, now), S.cyan),
              text(` · ${getSkipReasonLabel(routine.lastSkip.reason)}`, S.yellow),
            ],
            isWide: true,
          },
        ]
      : []),
    ...(routine.tokenUsage === null
      ? []
      : [{ label: 'tokens', value: tokenUsageValue(routine.tokenUsage), isWide: true }]),
    { label: 'timeout', value: [text(`${routine.timeoutMinutes} min`)] },
    {
      label: 'budget',
      value: [text(getBudgetLabel(routine.maxBudgetUsd, routine.maxBudgetTokens) ?? 'none')],
    },
    ...(routine.retries === 0
      ? []
      : [{ label: 'retries', value: [text(getRetriesLabel(routine.retries))], isWide: true }]),
    ...(routine.runs === 1
      ? []
      : [
          {
            label: 'runs',
            value: [text(getRunCountLabel(routine.runs, routine.maxParallel))],
            isWide: true,
          },
        ]),
  ];
  return [
    [
      text(routine.name, S.boldMagenta),
      ...(routine.running ? [text(`  ${spinner(now)} running`, S.boldYellow)] : []),
      ...(detail === undefined || detail.queuedRuns.length === 0
        ? []
        : [text(`  · ${getQueuedRunsLabel(detail.queuedRuns.length)}`, S.yellow)]),
      ...(routine.queuedWebhooks > 0
        ? [text(`  · ${formatQueueLabel(routine.queuedWebhooks)}`, S.yellow)]
        : []),
    ],
    ...wrapLine([text(sanitize(routine.description))], width),
    [],
    ...wrapLine(chips, width),
    [],
    ...detailRows(pairs, width),
  ];
}
