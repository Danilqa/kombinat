import { useLiveText, useLiveValue } from 'design-system';
import { checkIsWaitingForSlot } from 'domains/run/status';
import type { UsageLimitWait } from 'domains/transcript/types';
import { formatRelative } from 'utils/date-time';

const SOON_MS = 10_000;

interface WaitCountdown {
  countdown: string;
  isWaitingForSlot: boolean;
}

export function useWaitCountdown(wait: Pick<UsageLimitWait, 'continuesAt'>): WaitCountdown {
  const countdown = useLiveText(now =>
    new Date(wait.continuesAt).getTime() - now > SOON_MS
      ? `, ${formatRelative(wait.continuesAt, now)}`
      : '',
  );
  const isWaitingForSlot = useLiveValue(now => checkIsWaitingForSlot(wait, now));
  return { countdown, isWaitingForSlot };
}
