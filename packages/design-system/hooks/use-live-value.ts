import { useSyncExternalStore } from 'react';

const CLOCK_TICK_MS = 1000;

const clockListeners = new Set<() => void>();
let clockTimer: ReturnType<typeof setInterval> | undefined;
let clockNow = Date.now();

function subscribeToClock(listener: () => void): () => void {
  clockListeners.add(listener);
  if (clockTimer === undefined) {
    clockNow = Date.now();
    clockTimer = setInterval(() => {
      clockNow = Date.now();
      for (const clockListener of clockListeners) clockListener();
    }, CLOCK_TICK_MS);
  }
  return () => {
    clockListeners.delete(listener);
    if (clockListeners.size > 0) return;
    clearInterval(clockTimer);
    clockTimer = undefined;
  };
}

function getClockNow(): number {
  return clockTimer === undefined ? Date.now() : clockNow;
}

// The clock ticks every second, but a component re-renders only when its value changes.
export function useLiveValue<T extends string | boolean>(read: (now: number) => T): T {
  const readNow = () => read(getClockNow());
  return useSyncExternalStore(subscribeToClock, readNow, readNow);
}

export function useLiveText(format: (now: number) => string): string {
  return useLiveValue(format);
}
