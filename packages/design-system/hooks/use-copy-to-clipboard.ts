import { useEffect, useState } from 'react';
import { match } from 'ts-pattern';

const COPIED_MS = 1500;

export type CopyState = 'idle' | 'copied' | 'failed';

interface CopyToClipboardOptions {
  copiedMs?: number;
  failedMs?: number;
}

interface CopyToClipboard {
  state: CopyState;
  copy: (text: string) => void;
  reset: () => void;
}

async function writeToClipboard(text: string): Promise<void> {
  await navigator.clipboard.writeText(text);
}

export function useCopyToClipboard({
  copiedMs = COPIED_MS,
  failedMs,
}: CopyToClipboardOptions = {}): CopyToClipboard {
  const [state, setState] = useState<CopyState>('idle');
  const shownMs = match(state)
    .with('idle', () => undefined)
    .with('copied', () => copiedMs)
    .with('failed', () => failedMs)
    .exhaustive();

  useEffect(() => {
    if (shownMs === undefined) return;
    const timeout = setTimeout(() => setState('idle'), shownMs);
    return () => clearTimeout(timeout);
  }, [state, shownMs]);

  function copy(text: string) {
    writeToClipboard(text).then(
      () => setState('copied'),
      () => setState('failed'),
    );
  }

  function reset() {
    setState('idle');
  }

  return { state, copy, reset };
}
