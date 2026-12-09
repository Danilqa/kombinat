import { ChevronDown } from 'lucide-react';
import { Button, DropdownMenu } from 'design-system';
import { ALL_GROUPS, NO_GROUP } from 'domains/routine/constants';
import type { RoutineSummary } from 'domains/routine/types';
import { getGroupLabel, listGroupRoutines } from 'domains/routine/utils';

interface GroupOptionProps {
  value: string;
  label: string;
  count: number;
}

function GroupOption({ value, label, count }: GroupOptionProps) {
  return (
    <DropdownMenu.RadioItem value={value} className="gap-6">
      <span className="min-w-0 truncate">{label}</span>
      <span className="ml-auto text-fg-muted tabular-nums">{count}</span>
    </DropdownMenu.RadioItem>
  );
}

interface GroupFilterProps {
  routines: RoutineSummary[];
  groups: string[];
  group: string;
  onGroupChange: (group: string) => void;
}

export function GroupFilter({ routines, groups, group, onGroupChange }: GroupFilterProps) {
  const ungroupedCount = listGroupRoutines(routines, NO_GROUP).length;
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button variant="secondary" size="small" className="max-w-full">
          {group === ALL_GROUPS ? (
            'Group'
          ) : (
            <>
              <span className="text-fg-muted">Group: </span>
              <span className="truncate">{group === NO_GROUP ? 'None' : getGroupLabel(group)}</span>
            </>
          )}
          <ChevronDown
            aria-hidden="true"
            className="text-fg-muted transition-transform duration-200 ease-out-quint group-data-[state=open]/button:rotate-180"
          />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content
        align="start"
        collisionPadding={16}
        className="max-w-[calc(100vw-2rem)]"
      >
        <DropdownMenu.Label>Groups</DropdownMenu.Label>
        <DropdownMenu.RadioGroup value={group} onValueChange={onGroupChange}>
          <GroupOption value={ALL_GROUPS} label="All routines" count={routines.length} />
          {groups.map(name => (
            <GroupOption
              key={name}
              value={name}
              label={getGroupLabel(name)}
              count={listGroupRoutines(routines, name).length}
            />
          ))}
          {ungroupedCount > 0 && (
            <GroupOption value={NO_GROUP} label="No group" count={ungroupedCount} />
          )}
        </DropdownMenu.RadioGroup>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}
