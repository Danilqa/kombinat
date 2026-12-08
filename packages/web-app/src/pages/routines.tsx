import { Plus } from 'lucide-react';
import { Link } from 'react-router';
import { Button, Card, ErrorState, LoadingState, PageHeader, Tabs } from 'design-system';
import { ALL_GROUPS } from 'domains/routine/constants';
import type { RoutineSummary } from 'domains/routine/types';
import { buildGroupSummary, getGroupSummaryLabel, listGroups } from 'domains/routine/utils';
import { useCustomization } from '@web-app/customization';
import { useRoutines } from '@web-app/domains/routine/queries';
import { RoutinesTable } from '@web-app/domains/routine/components';
import { useTabSearchParam } from '@web-app/hooks';
import { DocumentTitle } from '@web-app/layout';
import { TEMPLATES_PATH } from '@web-app/paths';

interface RoutinesCardProps {
  routines: RoutineSummary[];
}

function RoutinesCard({ routines }: RoutinesCardProps) {
  return (
    <Card.Root className="overflow-visible">
      <RoutinesTable routines={routines} />
    </Card.Root>
  );
}

interface RoutinesViewProps {
  routines: RoutineSummary[];
}

function RoutinesView({ routines }: RoutinesViewProps) {
  const groups = listGroups(routines);
  const [group, setGroup] = useTabSearchParam([ALL_GROUPS, ...groups], 'group');
  if (groups.length === 0) return <RoutinesCard routines={routines} />;
  const grouped = routines.filter(routine => routine.group === group);
  return (
    <Tabs.Root value={group} onValueChange={setGroup} className="gap-4">
      <Tabs.List aria-label="Group" className="flex-wrap">
        <Tabs.Trigger value={ALL_GROUPS}>All</Tabs.Trigger>
        {groups.map(name => (
          <Tabs.Trigger key={name} value={name}>
            {name}
            <span className="text-fg-secondary tabular-nums">
              {routines.filter(routine => routine.group === name).length}
            </span>
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      <Tabs.Content value={group} className="space-y-3">
        {group !== ALL_GROUPS && (
          <p className="text-body-sm text-fg-muted">
            {getGroupSummaryLabel(buildGroupSummary(grouped))}
          </p>
        )}
        <RoutinesCard routines={group === ALL_GROUPS ? routines : grouped} />
      </Tabs.Content>
    </Tabs.Root>
  );
}

export function RoutinesPage() {
  const { routinesTitle = 'Routines' } = useCustomization();
  const { data, error, isPending } = useRoutines({ isPolling: true });

  return (
    <div>
      <DocumentTitle title="Routines" />
      <PageHeader.Root
        title={routinesTitle}
        count={
          data && (
            <>
              {data.length}
              <span className="sr-only"> {data.length === 1 ? 'routine' : 'routines'}</span>
            </>
          )
        }
        aside={
          // An icon on phones keeps the button on the title's line.
          <Button asChild size="small" className="tap-area max-sm:size-7 max-sm:px-0">
            <Link to={TEMPLATES_PATH}>
              <Plus aria-hidden="true" />
              <span className="max-sm:sr-only">New routine</span>
            </Link>
          </Button>
        }
      />
      {error && <ErrorState message={error.message} />}
      {isPending && <LoadingState />}
      {data && <RoutinesView routines={data} />}
    </div>
  );
}
