import { Ellipsis } from 'lucide-react';
import { Button, DropdownMenu, Icon } from 'design-system';
import { Text } from 'design-system/primitives';

interface CalendarOptionsProps {
  isHighlightingOverlaps: boolean;
  overlapCount: number | null;
  onHighlightOverlapsChange: (isHighlighting: boolean) => void;
}

export function CalendarOptions({
  isHighlightingOverlaps,
  overlapCount,
  onHighlightOverlapsChange,
}: CalendarOptionsProps) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button variant="tertiary" size="icon-small" aria-label="Calendar options">
          <Icon
            size="sm"
            icon={Ellipsis}
            className="transition-transform duration-md ease-out-quint group-data-[state=open]/button:rotate-90"
          />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content>
        <DropdownMenu.CheckboxItem
          checked={isHighlightingOverlaps}
          onCheckedChange={onHighlightOverlapsChange}
        >
          Highlight overlaps
          {overlapCount !== null && (
            <Text tone="muted" isNumeric className="ml-auto pl-6">
              {overlapCount} this week
            </Text>
          )}
        </DropdownMenu.CheckboxItem>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}
