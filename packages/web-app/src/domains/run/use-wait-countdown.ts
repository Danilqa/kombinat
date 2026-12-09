import { useLiveText, useLiveValue } from 'design-system';
import { checkIsWaitingForSlot, getWaitCountdownLabel } from 'domains/run/status';
import type { UsageLimitWait } from 'domains/transcript/types';

interface WaitCountdown {
  countdown: string;
  isWaitingForSlot: boolean;
}

export function useWaitCountdown(wait: Pick<UsageLimitWait, 'continuesAt'>): WaitCountdown {
  const countdown = useLiveText(now => getWaitCountdownLabel(wait, now));
  const isWaitingForSlot = useLiveValue(now => checkIsWaitingForSlot(wait, now));
  return { countdown, isWaitingForSlot };
}
