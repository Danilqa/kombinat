import { ALL_ROUTINES } from 'domains/routine/constants';
import type { RoutineSummary } from 'domains/routine/types';
import { FilterMenu, type FilterOption } from 'design-system';

interface RoutineFilterProps {
  routines: RoutineSummary[];
  routine: string;
  onRoutineChange: (routine: string) => void;
}

export function RoutineFilter({ routines, routine, onRoutineChange }: RoutineFilterProps) {
  const options: FilterOption[] = [
    { value: ALL_ROUTINES, label: 'All routines' },
    ...routines.map(({ name }) => ({ value: name, label: name })),
  ];
  return (
    <FilterMenu
      label="Routine"
      pluralLabel="Routines"
      options={options}
      value={routine}
      selectedLabel={routine === ALL_ROUTINES ? null : routine}
      onValueChange={onRoutineChange}
      onClear={() => onRoutineChange(ALL_ROUTINES)}
    />
  );
}
