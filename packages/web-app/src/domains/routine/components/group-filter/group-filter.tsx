import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button, DropdownMenu, Icon } from 'design-system';
import { Text } from 'design-system/primitives';
import { ALL_GROUPS, NO_GROUP } from 'domains/routine/constants';
import type { RoutineSummary } from 'domains/routine/types';
import { getGroupLabel, listGroupRoutines } from 'domains/routine/utils';
import { checkMatchesSearch } from 'utils/search';

const MAX_OPTIONS_WITHOUT_SEARCH = 10;

interface GroupOptionProps {
  value: string;
  label: string;
  count: number;
}

function GroupOption({ value, label, count }: GroupOptionProps) {
  return (
    <DropdownMenu.RadioItem value={value} className="gap-6">
      <Text className="min-w-0 truncate">{label}</Text>
      <Text tone="muted" isNumeric className="ml-auto">
        {count}
      </Text>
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
  const [search, setSearch] = useState('');
  const ungroupedCount = listGroupRoutines(routines, NO_GROUP).length;
  const options: GroupOptionProps[] = [
    { value: ALL_GROUPS, label: 'All routines', count: routines.length },
    ...groups.map(name => ({
      value: name,
      label: getGroupLabel(name),
      count: listGroupRoutines(routines, name).length,
    })),
    ...(ungroupedCount > 0 ? [{ value: NO_GROUP, label: 'No group', count: ungroupedCount }] : []),
  ];
  const hasSearch = options.length > MAX_OPTIONS_WITHOUT_SEARCH;
  const foundOptions = options.filter(option =>
    checkMatchesSearch(search, [option.label, option.value]),
  );
  return (
    <DropdownMenu.Root
      onOpenChange={isOpen => {
        if (isOpen) setSearch('');
      }}
    >
      <DropdownMenu.Trigger asChild>
        <Button variant="secondary" size="small" className="max-w-full">
          {group === ALL_GROUPS ? (
            'Group'
          ) : (
            <>
              <Text tone="muted">Group: </Text>
              <Text className="truncate">{group === NO_GROUP ? 'None' : getGroupLabel(group)}</Text>
            </>
          )}
          <Icon
            size="sm"
            icon={ChevronDown}
            tone="muted"
            className="transition-transform duration-md ease-out-quint group-data-[state=open]/button:rotate-180"
          />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align="start" collisionPadding={16} className="max-w-screen-inset">
        {hasSearch ? (
          <DropdownMenu.Search
            aria-label="Search groups"
            placeholder="Search groups"
            value={search}
            onChange={event => setSearch(event.target.value)}
          />
        ) : (
          <DropdownMenu.Label>Groups</DropdownMenu.Label>
        )}
        {foundOptions.length === 0 ? (
          <DropdownMenu.Empty>No groups match</DropdownMenu.Empty>
        ) : (
          <DropdownMenu.ScrollArea>
            <DropdownMenu.RadioGroup value={group} onValueChange={onGroupChange}>
              {foundOptions.map(option => (
                <GroupOption key={option.value} {...option} />
              ))}
            </DropdownMenu.RadioGroup>
          </DropdownMenu.ScrollArea>
        )}
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}
