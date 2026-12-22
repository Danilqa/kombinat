import { Fragment } from 'react';
import { Link } from 'react-router';
import { type DetailEntry, DetailList, RelativeTime } from 'design-system';
import { Text } from 'design-system/primitives';
import { getAccountLabel } from 'domains/agent/utils';
import { getChainConditionLabel } from 'domains/routine/chain';
import type { RoutineName } from 'domains/routine/ids';
import type { ChainCondition, ChainLink, RoutineSummary } from 'domains/routine/types';
import {
  getBudgetLabel,
  getRetriesLabel,
  getRunCountLabel,
  getWebhookPath,
} from 'domains/routine/utils';
import { getPollIntervalLabel } from 'domains/webhook/utils';
import { getGroupPath, getRoutinePath } from '@web-app/paths';

interface ChainedRoutineProps {
  name: RoutineName;
  condition: ChainCondition;
  hasApproval: boolean;
}

function ChainedRoutine({ name, condition, hasApproval }: ChainedRoutineProps) {
  return (
    <>
      <Text asChild hasHoverUnderline>
        <Link to={getRoutinePath(name)}>{name}</Link>
      </Text>
      , {getChainConditionLabel(condition, { hasApproval })}
    </>
  );
}

function getChainEntries(routine: RoutineSummary, nextRoutines: ChainLink[]): DetailEntry[] {
  const { startsAfter, startsWhen, approval } = routine;
  return [
    ...(startsAfter === null || startsWhen === null
      ? []
      : [
          {
            label: 'Starts after',
            value: (
              <ChainedRoutine name={startsAfter} condition={startsWhen} hasApproval={approval} />
            ),
            span: 'wide' as const,
          },
        ]),
    ...(nextRoutines.length === 0
      ? []
      : [
          {
            label: 'Then runs',
            value: nextRoutines.map(({ name, startsWhen, approval }, index) => (
              <Fragment key={name}>
                {index > 0 && <br />}
                {startsWhen !== null && (
                  <ChainedRoutine name={name} condition={startsWhen} hasApproval={approval} />
                )}
              </Fragment>
            )),
            span: 'wide' as const,
          },
        ]),
  ];
}

function getLimitEntries(routine: RoutineSummary): DetailEntry[] {
  return [
    { label: 'Timeout', value: `${routine.timeoutMinutes} min` },
    ...(routine.retries === 0
      ? []
      : [{ label: 'Retries', value: getRetriesLabel(routine.retries) }]),
    ...(routine.runs === 1
      ? []
      : [{ label: 'Runs', value: getRunCountLabel(routine.runs, routine.maxParallel) }]),
    {
      label: 'Budget',
      value: getBudgetLabel(routine.maxBudgetUsd, routine.maxBudgetTokens) ?? 'None',
    },
  ];
}

function getWebhookEntries(routine: RoutineSummary): DetailEntry[] {
  return [
    ...(routine.webhook
      ? [
          {
            label: 'Webhook',
            value: `POST ${getWebhookPath(routine.name)}`,
            isMono: true,
            span: 'wide' as const,
          },
        ]
      : []),
    ...(routine.webhookGate === null
      ? []
      : [
          {
            label: 'Webhook gate',
            value: routine.webhookGate,
            isMono: true,
            span: 'wide' as const,
          },
        ]),
    ...(routine.poll === null || routine.pollMinutes === null
      ? []
      : [
          {
            label: 'Poll',
            value: routine.poll,
            isMono: true,
            span: 'wide' as const,
          },
          { label: 'Polled', value: getPollIntervalLabel(routine.pollMinutes) },
        ]),
  ];
}

function getStatEntries(
  routine: RoutineSummary,
  hasAccount: boolean,
  nextRoutines: ChainLink[],
): DetailEntry[] {
  return [
    ...(routine.group === null
      ? []
      : [
          {
            label: 'Group',
            value: (
              <Text asChild hasHoverUnderline>
                <Link to={getGroupPath(routine.group)}>{routine.group}</Link>
              </Text>
            ),
          },
        ]),
    ...(hasAccount ? [{ label: 'Account', value: getAccountLabel(routine.account) }] : []),
    { label: 'Next run', value: <RelativeTime iso={routine.nextRunAt} isFocusable /> },
    ...getChainEntries(routine, nextRoutines),
    {
      label: 'Last run',
      value: <RelativeTime iso={routine.lastRun?.startedAt ?? null} isFocusable />,
    },
    ...getLimitEntries(routine),
    { label: 'Working directory', value: routine.cwd, isMono: true, span: 'wide' },
    ...(routine.worktree
      ? [
          {
            label: 'Worktree',
            value: `Each run gets its own, on a kombinat/${routine.name}-<run> branch`,
            span: 'wide' as const,
          },
        ]
      : []),
    { label: 'File', value: routine.file, isMono: true, span: 'wide' },
    ...(routine.check === null
      ? []
      : [{ label: 'Check', value: routine.check, isMono: true, span: 'full' as const }]),
    ...getWebhookEntries(routine),
    ...(routine.command === null
      ? []
      : [{ label: 'Command', value: routine.command, isMono: true, span: 'full' as const }]),
  ];
}

interface RoutineDetailListProps {
  routine: RoutineSummary;
  // Whether to name the login it runs on, which says nothing while every routine runs on one.
  hasAccount: boolean;
  // The routines that start after this one.
  nextRoutines: ChainLink[];
}

export function RoutineDetailList({ routine, hasAccount, nextRoutines }: RoutineDetailListProps) {
  return <DetailList entries={getStatEntries(routine, hasAccount, nextRoutines)} />;
}
