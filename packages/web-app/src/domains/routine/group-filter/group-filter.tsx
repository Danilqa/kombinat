import { ChevronDown } from 'lucide-react';
import { Button, DropdownMenu, PingingStatusDot, StatusDot } from 'design-system';
import { ALL_GROUPS } from 'domains/routine/constants';
import type { GroupSummary, RoutineSummary } from 'domains/routine/types';
import { buildGroupSummary, getGroupSummaryLabel } from 'domains/routine/utils';
import { getRunStatusTone } from 'domains/run/utils';

interface GroupDotProps {
  summary: GroupSummary;
}

function GroupDot({ summary }: GroupDotProps) {
  if (summary.failed > 0) return <StatusDot aria-hidden="true" tone={getRunStatusTone('failed')} />;
  if (summary.running > 0)
    return <PingingStatusDot aria-hidden="true" tone={getRunStatusTone('running')} isPinging />;
  return null;
}

interface GroupOptionProps {
  value: string;
  label: string;
  summary: GroupSummary;
}

function GroupOption({ value, label, summary }: GroupOptionProps) {
  return (
    <DropdownMenu.RadioItem value={value} className="h-auto items-start py-2 max-sm:h-auto">
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="flex items-center gap-1.5">
          {label}
          <GroupDot summary={summary} />
        </span>
        <span className="text-fg-muted tabular-nums">{getGroupSummaryLabel(summary)}</span>
      </span>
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
  const listGroupRoutines = (name: string) => routines.filter(routine => routine.group === name);
  const isAll = group === ALL_GROUPS;
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button variant="secondary" size="small" className="max-w-full">
          <span className="text-fg-muted">Group:</span>{' '}
          <span className="truncate">{isAll ? 'All' : group}</span>
          <GroupDot summary={buildGroupSummary(isAll ? routines : listGroupRoutines(group))} />
          <ChevronDown
            aria-hidden="true"
            className="text-fg-muted transition-transform duration-200 ease-out-quint group-data-[state=open]/button:rotate-180"
          />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content
        align="start"
        collisionPadding={16}
        className="w-96 max-w-[calc(100vw-2rem)]"
      >
        <DropdownMenu.RadioGroup value={group} onValueChange={onGroupChange}>
          <GroupOption
            value={ALL_GROUPS}
            label="All routines"
            summary={buildGroupSummary(routines)}
          />
          <DropdownMenu.Separator />
          {groups.map(name => (
            <GroupOption
              key={name}
              value={name}
              label={name}
              summary={buildGroupSummary(listGroupRoutines(name))}
            />
          ))}
        </DropdownMenu.RadioGroup>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}
