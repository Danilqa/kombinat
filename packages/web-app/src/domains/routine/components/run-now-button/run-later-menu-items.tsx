import { useState } from 'react';
import { CalendarClock, Clock } from 'lucide-react';

import { DropdownMenu } from 'design-system';
import { Text } from 'design-system/primitives';
import { getRunLaterPresets } from 'domains/scheduler/utils';
import { formatDayTime } from 'utils/date-time';

interface RunLaterMenuItemsProps {
  onSchedule: (at: Date) => void;
  onPickTime: () => void;
}

export function RunLaterMenuItems({ onSchedule, onPickTime }: RunLaterMenuItemsProps) {
  // The menu mounts its items each time it opens, so the times count from the moment it opens.
  const [presets] = useState(() => getRunLaterPresets(new Date()));
  return (
    <DropdownMenu.Group>
      <DropdownMenu.Label>Run once later</DropdownMenu.Label>
      {presets.map(({ label, at }) => (
        <DropdownMenu.Item key={label} onSelect={() => onSchedule(at)}>
          <Clock aria-hidden="true" />
          {label}
          <Text tone="muted" isNumeric className="ml-auto pl-4">
            {formatDayTime(at.toISOString())}
          </Text>
        </DropdownMenu.Item>
      ))}
      <DropdownMenu.Item onSelect={onPickTime}>
        <CalendarClock aria-hidden="true" />
        Pick a time…
      </DropdownMenu.Item>
    </DropdownMenu.Group>
  );
}
