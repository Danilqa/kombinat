import { Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import {
  Button,
  Card,
  ErrorState,
  PageHeader,
  Icon,
  Tooltip,
  useStoredBoolean,
} from 'design-system';
import { Text, HStack, Box } from 'design-system/primitives';
import { ALL_GROUPS, NO_GROUP } from 'domains/routine/constants';
import type { RoutineSummary } from 'domains/routine/types';
import { listGroupRoutines, listGroups } from 'domains/routine/utils';
import { useCustomization } from '@web-app/customization';
import { useRoutines } from '@web-app/domains/routine/queries';
import { GroupFilter, RoutinesTable, RoutinesViewMenu } from '@web-app/domains/routine/components';
import { useTabSearchParam } from '@web-app/hooks';
import { DocumentTitle } from '@web-app/layout';
import { TEMPLATES_PATH } from '@web-app/paths';
import { QueryErrorBoundary } from '@web-app/query-boundary';

const SHOW_TOKENS_KEY = 'kombinat:routines:show-token-usage';

interface RoutinesHeaderProps {
  title: string;
  count?: number;
  filter?: ReactNode;
  viewMenu?: ReactNode;
}

function RoutinesHeader({ title, count, filter, viewMenu }: RoutinesHeaderProps) {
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
        <HStack align="center" gap="2" className="min-w-0 max-sm:contents">
          {filter && <Box className="min-w-0 max-sm:order-last max-sm:w-full">{filter}</Box>}
          <HStack align="center" gap="2">
            {viewMenu}
            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <Button asChild variant="soft" size="icon-medium" tapArea="around">
                  <Link to={TEMPLATES_PATH} aria-label="New routine">
                    <Icon icon={Plus} size="sm" />
                  </Link>
                </Button>
              </Tooltip.Trigger>
              <Tooltip.Content>New routine</Tooltip.Content>
            </Tooltip.Root>
          </HStack>
        </HStack>
      }
    />
  );
}

interface RoutinesCardProps {
  routines: RoutineSummary[];
  isShowingTokens: boolean;
}

function RoutinesCard({ routines, isShowingTokens }: RoutinesCardProps) {
  return (
    <Card.Root surface="sunken" className="overflow-visible">
      <RoutinesTable routines={routines} isShowingTokens={isShowingTokens} />
    </Card.Root>
  );
}

interface RoutinesContentProps {
  title: string;
}

function RoutinesContent({ title }: RoutinesContentProps) {
  const { data: routines, error } = useRoutines({ isPolling: true });
  const groups = listGroups(routines);
  const hasUngroupedRoutines = listGroupRoutines(routines, NO_GROUP).length > 0;
  const [group, setGroup] = useTabSearchParam(
    [ALL_GROUPS, ...groups, ...(hasUngroupedRoutines ? [NO_GROUP] : [])],
    'group',
  );
  const shownRoutines = listGroupRoutines(routines, group);
  const [isShowingTokens, setIsShowingTokens] = useStoredBoolean(SHOW_TOKENS_KEY, false);

  return (
    <>
      <RoutinesHeader
        title={title}
        count={shownRoutines.length}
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
        viewMenu={
          <RoutinesViewMenu
            isShowingTokens={isShowingTokens}
            onShowingTokensChange={setIsShowingTokens}
          />
        }
      />
      {error && <ErrorState message={error.message} />}
      <RoutinesCard routines={shownRoutines} isShowingTokens={isShowingTokens} />
    </>
  );
}

export function RoutinesPage() {
  const { pages } = useCustomization();
  const title = pages?.routines?.title ?? 'Routines';

  return (
    <Box>
      <DocumentTitle title="Routines" />
      <QueryErrorBoundary
        renderError={error => (
          <>
            <RoutinesHeader title={title} />
            <ErrorState message={error.message} />
          </>
        )}
      >
        <RoutinesContent title={title} />
      </QueryErrorBoundary>
    </Box>
  );
}
