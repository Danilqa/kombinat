import { Workflow } from 'lucide-react';
import { Badge, Command } from 'design-system';
import { Text } from 'design-system/primitives';
import type { RoutineSummary } from 'domains/routine/types';

interface RoutineCommandItemProps {
  routine: RoutineSummary;
  value: string;
  onSelect: () => void;
}

export function RoutineCommandItem({ routine, value, onSelect }: RoutineCommandItemProps) {
  return (
    <Command.Item value={value} onSelect={onSelect}>
      <Workflow aria-hidden="true" />
      <Text weight="medium" tone="fg" className="max-w-1/2 truncate">
        {routine.name}
      </Text>
      <Text tone="muted" className="min-w-0 flex-1 truncate">
        {routine.description}
      </Text>
      {!routine.enabled && (
        <Badge size="small" variant="ghost">
          Disabled
        </Badge>
      )}
      <Badge size="small" className="max-w-40 max-sm:hidden">
        <Text className="truncate">{routine.scheduleHuman}</Text>
      </Badge>
    </Command.Item>
  );
}
