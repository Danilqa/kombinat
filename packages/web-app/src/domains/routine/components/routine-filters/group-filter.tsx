import { ALL_GROUPS, NO_GROUP } from 'domains/routine/constants';
import type { RoutineSummary } from 'domains/routine/types';
import { getGroupLabel, listGroupRoutines } from 'domains/routine/utils';
import { FilterMenu, type FilterOption } from 'design-system';

interface GroupFilterProps {
  routines: RoutineSummary[];
  groups: string[];
  group: string;
  onGroupChange: (group: string) => void;
}

export function GroupFilter({ routines, groups, group, onGroupChange }: GroupFilterProps) {
  const ungroupedCount = listGroupRoutines(routines, NO_GROUP).length;
  const options: FilterOption[] = [
    { value: ALL_GROUPS, label: 'All routines', count: routines.length },
    ...groups.map(name => ({
      value: name,
      label: getGroupLabel(name),
      count: listGroupRoutines(routines, name).length,
    })),
    ...(ungroupedCount > 0 ? [{ value: NO_GROUP, label: 'No group', count: ungroupedCount }] : []),
  ];
  return (
    <FilterMenu
      label="Group"
      pluralLabel="Groups"
      options={options}
      value={group}
      selectedLabel={
        group === ALL_GROUPS ? null : group === NO_GROUP ? 'None' : getGroupLabel(group)
      }
      onValueChange={onGroupChange}
      onClear={() => onGroupChange(ALL_GROUPS)}
    />
  );
}
