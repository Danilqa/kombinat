import { getChainConditionLabel, listNextRoutines } from 'domains/routine/chain';
import type { RoutineName } from 'domains/routine/ids';
import type { ChainCondition, RoutineDetail, RoutineSummary } from 'domains/routine/types';
import { getBudgetLabel, getRetriesLabel, getRunCountLabel } from 'domains/routine/utils';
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
    text(`, ${getChainConditionLabel(condition, { hasApproval })}`, S.dim),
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

function optionalTextPairs(label: string, value: string | null, style?: string): DetailPair[] {
  return value === null ? [] : [{ label, value: [text(value, style)], isWide: true }];
}

function chipsLine(routine: RoutineSummary): Line {
  const dot = text(' · ', S.dim);
  return [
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
}

function pollPairs(routine: RoutineSummary): DetailPair[] {
  if (routine.poll === null || routine.pollMinutes === null) return [];
  return [
    {
      label: 'poll',
      value: [
        text(routine.poll, S.cyan),
        text(` · ${getPollIntervalLabel(routine.pollMinutes).toLowerCase()}`, S.dim),
      ],
      isWide: true,
    },
  ];
}

function settingPairs(routine: RoutineSummary): DetailPair[] {
  return [
    ...optionalTextPairs('account', routine.account, S.cyan),
    ...optionalTextPairs('group', routine.group),
    { label: 'cwd', value: [text(routine.cwd)], isWide: true },
    ...(routine.worktree
      ? [{ label: 'worktree', value: [text('each run gets its own')], isWide: true }]
      : []),
    ...optionalTextPairs('command', routine.command, S.cyan),
    { label: 'file', value: [text(routine.file)], isWide: true },
    ...optionalTextPairs('check', routine.check, S.cyan),
    ...(routine.metrics.length === 0
      ? []
      : [
          {
            label: 'metrics',
            value: [text(routine.metrics.map(getMetricLabel).join(', '))],
            isWide: true,
          },
        ]),
    ...pollPairs(routine),
  ];
}

function oneTimeRunPairs(detail: RoutineDetail | undefined): DetailPair[] {
  if (detail === undefined || detail.oneTimeRuns.length === 0) return [];
  return [
    {
      label: 'run once',
      value: [text(detail.oneTimeRuns.map(({ at }) => formatDayTime(at)).join(' · '))],
      isWide: true,
    },
  ];
}

function lastRunValue(routine: RoutineSummary, now: number): Line {
  const lastRun = routine.lastRun;
  return lastRun
    ? [
        ...statusBadge(lastRun.status, now),
        text(` · ${formatRelativeCompact(lastRun.startedAt, now)}`, S.cyan),
      ]
    : [text('never', S.dim)];
}

function lastSkipPairs(routine: RoutineSummary, now: number): DetailPair[] {
  if (!routine.lastSkip) return [];
  return [
    {
      label: 'last skip',
      value: [
        text(formatRelativeCompact(routine.lastSkip.at, now), S.cyan),
        text(` · ${getSkipReasonLabel(routine.lastSkip.reason)}`, S.yellow),
      ],
      isWide: true,
    },
  ];
}

function activityPairs(
  routine: RoutineSummary,
  detail: RoutineDetail | undefined,
  now: number,
): DetailPair[] {
  return [
    { label: 'next run', value: timeValue(routine.nextRunAt, now), isWide: true },
    ...chainPairs(routine, detail),
    ...oneTimeRunPairs(detail),
    { label: 'last run', value: lastRunValue(routine, now), isWide: true },
    ...lastSkipPairs(routine, now),
    ...(routine.tokenUsage === null
      ? []
      : [{ label: 'tokens', value: tokenUsageValue(routine.tokenUsage), isWide: true }]),
  ];
}

function limitPairs(routine: RoutineSummary): DetailPair[] {
  return [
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
}

function titleLine(routine: RoutineSummary, now: number): Line {
  return [
    text(routine.name, S.boldMagenta),
    ...(routine.running ? [text(`  ${spinner(now)} running`, S.boldYellow)] : []),
    ...(routine.queueLength > 0
      ? [text(`  · ${formatQueueLabel(routine.queueLength)}`, S.yellow)]
      : []),
  ];
}

export function routineHeaderLines(
  summary: RoutineSummary,
  detail: RoutineDetail | undefined,
  width: number,
  now: number,
): Line[] {
  const routine = detail ?? summary;
  const pairs: DetailPair[] = [
    ...settingPairs(routine),
    ...activityPairs(routine, detail, now),
    ...limitPairs(routine),
  ];
  return [
    titleLine(routine, now),
    ...wrapLine([text(sanitize(routine.description))], width),
    [],
    ...wrapLine(chipsLine(routine), width),
    [],
    ...detailRows(pairs, width),
  ];
}
