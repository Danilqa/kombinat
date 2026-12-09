import { useEffect, useEffectEvent } from 'react';
import { match } from 'ts-pattern';
import type { CalendarView } from './calendar-layout';
import type { StepDirection } from './use-swipe-panels';

interface CalendarShortcutActions {
  slide: (direction: StepDirection, behavior?: ScrollBehavior) => void;
  showToday: (behavior?: ScrollBehavior) => void;
  showView: (view: CalendarView) => void;
}

function checkIsTypingTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName))
  );
}

export function useCalendarShortcuts({ slide, showToday, showView }: CalendarShortcutActions) {
  const handleShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey || checkIsTypingTarget(event.target)) {
      return;
    }
    // Shortcuts jump at once, so pressing them again and again never waits for a slide.
    match(event.key.toLowerCase())
      .with('j', 'n', () => slide(1, 'instant'))
      .with('k', 'p', () => slide(-1, 'instant'))
      .with('t', () => showToday('instant'))
      .with('d', () => showView('day'))
      .with('w', () => showView('week'))
      .otherwise(() => undefined);
  });

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => handleShortcut(event);
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
}
