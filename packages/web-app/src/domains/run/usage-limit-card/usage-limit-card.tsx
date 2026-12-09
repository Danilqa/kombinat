import { Hourglass, Loader } from 'lucide-react';
import { useId, useState } from 'react';
import { isMatching } from 'ts-pattern';

import { Button, Callout, Icon, useLiveText, useLiveValue } from 'design-system';
import { Text, HStack } from 'design-system/primitives';
import { getUsageLimitLabel } from 'domains/agent/plan-usage';
import { getAgentLabel } from 'domains/agent/utils';
import { checkIsWaitingForSlot } from 'domains/run/status';
import type { RunRecord, UsageLimitWaitAction } from 'domains/run/types';
import type { UsageLimitWait } from 'domains/transcript/types';
import { formatClockOrDayTime, formatRelative } from 'utils/date-time';
import { useSendWaitAction } from '../queries';

const SOON_MS = 10_000;

interface UsageLimitCardProps {
  run: RunRecord;
  wait: UsageLimitWait;
}

export function UsageLimitCard({ run, wait }: UsageLimitCardProps) {
  const titleId = useId();
  // The runner takes the action within a second, and this card goes away once it has.
  const [requested, setRequested] = useState<UsageLimitWaitAction | null>(null);
  const { mutate, isPending, error } = useSendWaitAction(run.routine, run.id, setRequested);
  const countdown = useLiveText(now =>
    new Date(wait.continuesAt).getTime() - now > SOON_MS
      ? `, ${formatRelative(wait.continuesAt, now)}`
      : '',
  );
  const isWaitingForSlot = useLiveValue(now => checkIsWaitingForSlot(wait, now));
  const isBusy = isPending || requested !== null;
  const isContinuing = isMatching('continue', requested);
  const isStopping = isMatching('stop', requested);

  function act(action: UsageLimitWaitAction) {
    if (!isBusy) mutate(action);
  }

  return (
    <Callout.Root tone="info" aria-labelledby={titleId} className="mb-6">
      <Callout.Title id={titleId} icon={Hourglass} iconTone="info">
        {isWaitingForSlot ? (
          'Waiting for a free run slot'
        ) : (
          <>
            Waiting for {getAgentLabel(run.agent)}&rsquo;s {getUsageLimitLabel(wait.limit)} to reset
          </>
        )}
      </Callout.Title>
      <Callout.Description>
        The agent stopped at{' '}
        <Text dateTime={wait.stoppedAt} as="time" tone="secondary" isNumeric>
          {formatClockOrDayTime(wait.stoppedAt)}
        </Text>
        {isWaitingForSlot ? (
          <>
            {' '}
            and the {getUsageLimitLabel(wait.limit)} has reset. All run slots are taken, so Kombinat
            continues its session as soon as another run finishes.
          </>
        ) : (
          <>
            . Kombinat continues its session at{' '}
            <Text dateTime={wait.continuesAt} as="time" weight="medium" tone="fg" isNumeric>
              {formatClockOrDayTime(wait.continuesAt)}
            </Text>
            {countdown}, right where it left off.
          </>
        )}
      </Callout.Description>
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
            {isContinuing && <Icon icon={Loader} size="sm" spin="regular" />}
            {isContinuing ? 'Continuing…' : 'Continue now'}
          </Button>
          <Button
            variant="tertiary"
            size="small"
            phoneSize="large"
            aria-disabled={isBusy || undefined}
            onClick={() => act('stop')}
          >
            {isStopping && <Icon icon={Loader} size="sm" spin="regular" />}
            {isStopping ? 'Stopping…' : 'Stop waiting'}
          </Button>
        </HStack>
        <Text as="p" variant="caption" tone="muted">
          <Text as="code" font="mono" tone="secondary">
            onUsageLimit: fail
          </Text>{' '}
          in the routine fails the run instead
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
    </Callout.Root>
  );
}
