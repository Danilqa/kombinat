import { CalendarDays, Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Button, Card, ErrorState, LoadingState, PageHeader } from 'design-system';
import { Text, HStack, Box } from 'design-system/primitives';
import { ALL_GROUPS, NO_GROUP } from 'domains/routine/constants';
import type { RoutineSummary } from 'domains/routine/types';
import { listGroupRoutines, listGroups } from 'domains/routine/utils';
import { useCustomization } from '@web-app/customization';
import { useRoutines } from '@web-app/domains/routine/queries';
import { GroupFilter, RoutinesTable } from '@web-app/domains/routine/components';
import { useTabSearchParam } from '@web-app/hooks';
import { DocumentTitle } from '@web-app/layout';
import { CALENDAR_PATH, TEMPLATES_PATH } from '@web-app/paths';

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
            <Text className="sr-only"> {count === 1 ? 'routine' : 'routines'}</Text>
          </>
        )
      }
      aside={
        <HStack align="center" gap="3" className="min-w-0 max-sm:contents">
          {filter && <Box className="min-w-0 max-sm:order-last max-sm:w-full">{filter}</Box>}
          <HStack align="center" gap="3" className="shrink-0">
            <Button asChild variant="secondary" size="small" isIconOnPhone tapArea="around">
              <Link to={CALENDAR_PATH}>
                <CalendarDays aria-hidden="true" />
                <Text className="max-sm:sr-only">Calendar</Text>
              </Link>
            </Button>
            <Button asChild size="small" isIconOnPhone tapArea="around">
              <Link to={TEMPLATES_PATH}>
                <Plus aria-hidden="true" />
                <Text className="max-sm:sr-only">New routine</Text>
              </Link>
            </Button>
          </HStack>
        </HStack>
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
  const { pages } = useCustomization();
  const title = pages?.routines?.title ?? 'Routines';
  const { data, error, isPending } = useRoutines({ isPolling: true });
  const routines = data ?? [];
  const groups = listGroups(routines);
  const hasUngroupedRoutines = listGroupRoutines(routines, NO_GROUP).length > 0;
  const [group, setGroup] = useTabSearchParam(
    [ALL_GROUPS, ...groups, ...(hasUngroupedRoutines ? [NO_GROUP] : [])],
    'group',
  );
  const shownRoutines = listGroupRoutines(routines, group);

  return (
    <Box>
      <DocumentTitle title="Routines" />
      <RoutinesHeader
        title={title}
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
    </Box>
  );
}
