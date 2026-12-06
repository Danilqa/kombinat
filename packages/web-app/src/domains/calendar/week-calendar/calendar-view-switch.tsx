import { Button, SlidingPill, cn } from 'design-system';
import type { CalendarView } from './calendar-layout';

interface ViewOption {
  view: CalendarView;
  label: string;
  shortcut: string;
}

const VIEW_OPTIONS: ViewOption[] = [
  { view: 'week', label: 'Week', shortcut: 'W' },
  { view: 'day', label: 'Day', shortcut: 'D' },
];

interface CalendarViewSwitchProps {
  view: CalendarView;
  onViewChange: (view: CalendarView) => void;
}

export function CalendarViewSwitch({ view, onViewChange }: CalendarViewSwitchProps) {
  return (
    <div role="group" aria-label="Calendar view" className="relative flex items-center gap-1">
      <SlidingPill activeSelector="[data-active]" />
      {VIEW_OPTIONS.map(option => {
        const isSelected = option.view === view;
        return (
          <Button
            key={option.view}
            variant="tertiary"
            size="small"
            data-active={isSelected || undefined}
            aria-pressed={isSelected}
            aria-keyshortcuts={option.shortcut}
            className={cn(
              'relative text-nav-sm forced-colors:underline-offset-4',
              isSelected &&
                'text-fg forced-colors:underline interactive:hover:bg-transparent interactive:active:bg-transparent',
            )}
            onClick={() => onViewChange(option.view)}
          >
            {option.label}
          </Button>
        );
      })}
    </div>
  );
}
