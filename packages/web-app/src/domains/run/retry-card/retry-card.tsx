import { Loader, RotateCcw } from 'lucide-react';
import { useId, useState } from 'react';
import { isMatching, match } from 'ts-pattern';

import { Button, Callout, Icon, useLiveText, useLiveValue } from 'design-system';
import { Text, HStack } from 'design-system/primitives';
import { RETRY_DELAY_MINUTES } from 'domains/run/constants';
import { checkIsWaitingForSlot, getAttemptLabel, getRunStatusLabel } from 'domains/run/status';
import type { RunRecord, UsageLimitWaitAction } from 'domains/run/types';
import type { RunRetry } from 'domains/transcript/types';
import { toPreview } from 'domains/transcript/utils';
import { formatClockOrDayTime, formatRelative } from 'utils/date-time';
import { useSendWaitAction } from '../queries';

const SOON_MS = 10_000;

interface RetryActionsProps {
  run: RunRecord;
  retry: RunRetry;
}

function RetryActions({ run, retry }: RetryActionsProps) {
  // The runner takes the action within a second, and the run leaves this state once it has.
  const [requested, setRequested] = useState<UsageLimitWaitAction | null>(null);
  const { mutate, isPending, error } = useSendWaitAction(run.routine, run.id, setRequested);
  const isBusy = isPending || requested !== null;
  const isRetrying = isMatching('continue', requested);
  const isStopping = isMatching('stop', requested);

  function act(action: UsageLimitWaitAction) {
    if (!isBusy) mutate(action);
  }

  return (
    <>
      <HStack
        isWrapping
        align="center"
        justify="between"
        gapX="4"
        gapY="3"
        className="mt-4 sm:pl-6"
      >
        <HStack align="center" gap="2">
          <Button
            variant="secondary"
            size="small"
            phoneSize="large"
            aria-disabled={isBusy || undefined}
            onClick={() => act('continue')}
          >
            {isRetrying && <Icon icon={Loader} size="sm" spin="regular" />}
            {isRetrying ? 'Retrying…' : 'Retry now'}
          </Button>
          <Button
            variant="tertiary"
            size="small"
            phoneSize="large"
            aria-disabled={isBusy || undefined}
            onClick={() => act('stop')}
          >
            {isStopping && <Icon icon={Loader} size="sm" spin="regular" />}
            {isStopping ? 'Stopping…' : 'Stop retrying'}
          </Button>
        </HStack>
        <Text as="p" variant="caption" tone="muted">
          <Text as="code" font="mono" tone="secondary">
            retries: {retry.attempts - 1}
          </Text>{' '}
          in the routine, {RETRY_DELAY_MINUTES} min apart
        </Text>
      </HStack>
      {error && (
        <Text
          role="alert"
          as="p"
          variant="body-sm"
          tone="negative"
          className="mt-3 animate-in duration-md fade-in sm:pl-6"
        >
          {error.message}
        </Text>
      )}
    </>
  );
}

interface RetryWaitTextProps {
  retry: RunRetry;
}

function RetryWaitText({ retry }: RetryWaitTextProps) {
  const countdown = useLiveText(now =>
    new Date(retry.continuesAt).getTime() - now > SOON_MS
      ? `, ${formatRelative(retry.continuesAt, now)}`
      : '',
  );
  const isWaitingForSlot = useLiveValue(now => checkIsWaitingForSlot(retry, now));
  if (isWaitingForSlot) {
    return ' All run slots are taken. Kombinat retries as soon as another run finishes.';
  }
  return (
    <>
      {retry.continuesSession
        ? ' Kombinat continues its session right where it left off at '
        : ' Kombinat starts it over at '}
      <Text dateTime={retry.continuesAt} as="time" weight="medium" tone="fg" isNumeric>
        {formatClockOrDayTime(retry.continuesAt)}
      </Text>
      {/* A short relative time such as "in 4 min." ends with its own period. */}
      {countdown.endsWith('.') ? countdown : `${countdown}.`}
    </>
  );
}

function getTitle(run: RunRecord, retry: RunRetry): string {
  return match(run.status)
    .with(
      'retrying',
      () => `Attempt ${retry.attempt - 1} of ${retry.attempts} stopped with an error`,
    )
    .with('running', () => `${getAttemptLabel(retry)} is running`)
    .with('waiting', () => `${getAttemptLabel(retry)} is waiting for the limit to reset`)
    .otherwise(
      status => `${getRunStatusLabel(status)} on attempt ${retry.attempt} of ${retry.attempts}`,
    );
}

interface RetryCardProps {
  run: RunRecord;
  retry: RunRetry;
}

export function RetryCard({ run, retry }: RetryCardProps) {
  const titleId = useId();
  const isRetrying = isMatching('retrying', run.status);
  const error = toPreview(retry.error);
  return (
    <Callout.Root tone={isRetrying ? 'info' : 'neutral'} aria-labelledby={titleId} className="mb-6">
      <Callout.Title id={titleId} icon={RotateCcw} iconTone="info">
        {getTitle(run, retry)}
      </Callout.Title>
      <Callout.Description className="wrap-anywhere">
        Attempt {retry.attempt - 1} stopped at{' '}
        <Text dateTime={retry.stoppedAt} as="time" tone="secondary" isNumeric>
          {formatClockOrDayTime(retry.stoppedAt)}
        </Text>
        :{' '}
        <Text font="mono" tone="secondary">
          {error}
        </Text>
        {/[.!?…]$/.test(error) ? '' : '.'}
        {isRetrying ? (
          <RetryWaitText retry={retry} />
        ) : retry.continuesSession ? (
          ` Attempt ${retry.attempt} continued the same session, right where it left off.`
        ) : (
          ` Attempt ${retry.attempt} started over.`
        )}
      </Callout.Description>
      {isRetrying && <RetryActions run={run} retry={retry} />}
    </Callout.Root>
  );
}
