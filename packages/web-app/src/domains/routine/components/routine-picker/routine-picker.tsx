import { useState } from 'react';
import { Check, ChevronDown, Workflow } from 'lucide-react';
import { Button, Command, Icon, Popover, cn } from 'design-system';
import { Text } from 'design-system/primitives';
import type { RoutineName } from 'domains/routine/ids';
import type { RoutineSummary } from 'domains/routine/types';
import { checkRoutineMatchesSearch } from 'domains/routine/search';

const PLACEHOLDER = 'Choose a routine';

interface RoutinePickerProps {
  routines: RoutineSummary[];
  value: RoutineName | null;
  onChange: (name: RoutineName) => void;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

export function RoutinePicker({
  routines,
  value,
  onChange,
  isOpen,
  onOpenChange,
}: RoutinePickerProps) {
  const [search, setSearch] = useState('');
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) setSearch('');
  }
  const foundRoutines = routines.filter(routine => checkRoutineMatchesSearch(routine, search));

  function choose(name: RoutineName) {
    onChange(name);
    onOpenChange(false);
  }

  return (
    <Popover.Root open={isOpen} onOpenChange={onOpenChange}>
      <Popover.Trigger asChild>
        <Button
          type="button"
          variant="secondary"
          size="small"
          aria-label={value === null ? 'Choose a routine' : `Routine ${value}`}
          tapArea="around"
          className="max-w-full min-w-0 shrink-0"
        >
          <Icon size="sm" icon={Workflow} tone="muted" />
          {/* Every name takes the same cell, so a pick keeps the width and the path beside it. */}
          <Text className="grid min-w-0">
            {[PLACEHOLDER, ...routines.map(({ name }) => name)].map(label => (
              <Text key={label} aria-hidden className="invisible col-start-1 row-start-1 truncate">
                {label}
              </Text>
            ))}
            <Text
              tone={value === null ? 'secondary' : undefined}
              className="col-start-1 row-start-1 truncate"
            >
              {value ?? PLACEHOLDER}
            </Text>
          </Text>
          <Icon
            size="sm"
            icon={ChevronDown}
            tone="muted"
            className="transition-transform duration-md ease-out-quint group-data-[state=open]/button:rotate-180"
          />
        </Button>
      </Popover.Trigger>
      <Popover.Content
        align="start"
        collisionPadding={12}
        isFlush
        className="w-80 max-w-screen-inset"
      >
        <Command.Root size="small" shouldFilter={false}>
          <Command.Input
            aria-label="Search routines"
            placeholder="Search routines"
            value={search}
            onValueChange={setSearch}
          />
          <Command.Empty>
            {routines.length === 0 ? (
              <>
                No routines yet. Add a markdown file to{' '}
                <Text as="code" font="mono">
                  routines/
                </Text>{' '}
                to create one.
              </>
            ) : (
              'No routines match'
            )}
          </Command.Empty>
          <Command.List>
            {foundRoutines.map(routine => (
              <Command.Item
                key={routine.name}
                value={routine.name}
                onSelect={() => choose(routine.name)}
              >
                <Text className="min-w-0 flex-1">
                  <Text weight="medium" tone="fg" className="block truncate">
                    {routine.name}
                  </Text>
                  {routine.description !== '' && (
                    <Text variant="body-sm" tone="muted" className="block truncate">
                      {routine.description}
                    </Text>
                  )}
                </Text>
                {routine.running && (
                  <Text variant="body-sm" tone="muted">
                    Running
                  </Text>
                )}
                <Icon
                  size="md"
                  icon={Check}
                  className={cn(routine.name !== value && 'invisible')}
                />
              </Command.Item>
            ))}
          </Command.List>
        </Command.Root>
      </Popover.Content>
    </Popover.Root>
  );
}
