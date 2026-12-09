import { SegmentedControl } from 'design-system';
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
    <SegmentedControl.Root aria-label="Calendar view">
      {VIEW_OPTIONS.map(option => (
        <SegmentedControl.Item
          key={option.view}
          isSelected={option.view === view}
          aria-keyshortcuts={option.shortcut}
          onClick={() => onViewChange(option.view)}
        >
          {option.label}
        </SegmentedControl.Item>
      ))}
    </SegmentedControl.Root>
  );
}
