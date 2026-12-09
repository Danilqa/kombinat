import { Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Button, Card, ErrorState, LoadingState, PageHeader } from 'design-system';
import { ALL_GROUPS } from 'domains/routine/constants';
import type { RoutineSummary } from 'domains/routine/types';
import { listGroups } from 'domains/routine/utils';
import { useCustomization } from '@web-app/customization';
import { useRoutines } from '@web-app/domains/routine/queries';
import { GroupFilter, RoutinesTable } from '@web-app/domains/routine/components';
import { useTabSearchParam } from '@web-app/hooks';
import { DocumentTitle } from '@web-app/layout';
import { TEMPLATES_PATH } from '@web-app/paths';

interface RoutinesHeaderProps {
  title: string;
  count: number | undefined;
  filter: ReactNode;
}

function RoutinesHeader({ title, count, filter }: RoutinesHeaderProps) {
  return (
    <PageHeader.Root
      title={title}
      count={
        count === undefined ? undefined : (
          <>
            {count}
            <span className="sr-only"> {count === 1 ? 'routine' : 'routines'}</span>
          </>
        )
      }
      aside={
        <div className="flex min-w-0 items-center gap-3 max-sm:contents">
          {filter && <div className="min-w-0 max-sm:order-last max-sm:w-full">{filter}</div>}
          <Button asChild size="small" className="tap-area max-sm:size-7 max-sm:px-0">
            <Link to={TEMPLATES_PATH}>
              <Plus aria-hidden="true" />
              <span className="max-sm:sr-only">New routine</span>
            </Link>
          </Button>
        </div>
      }
    />
  );
}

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

export function RoutinesPage() {
  const { routinesTitle = 'Routines' } = useCustomization();
  const { data, error, isPending } = useRoutines({ isPolling: true });
  const routines = data ?? [];
  const groups = listGroups(routines);
  const [group, setGroup] = useTabSearchParam([ALL_GROUPS, ...groups], 'group');
  const shownRoutines =
    group === ALL_GROUPS ? routines : routines.filter(routine => routine.group === group);

  return (
    <div>
      <DocumentTitle title="Routines" />
      <RoutinesHeader
        title={routinesTitle}
        count={data && shownRoutines.length}
        filter={
          groups.length > 0 && (
            <GroupFilter
              routines={routines}
              groups={groups}
              group={group}
              onGroupChange={setGroup}
            />
          )
        }
      />
      {error && <ErrorState message={error.message} />}
      {isPending && <LoadingState />}
      {data && <RoutinesCard routines={shownRoutines} />}
    </div>
  );
}
