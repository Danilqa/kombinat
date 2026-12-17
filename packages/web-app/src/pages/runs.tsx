import { Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Button, ErrorState, PageHeader, Icon, Tooltip } from 'design-system';
import { Box, HStack } from 'design-system/primitives';
import { ALL_ROUTINES } from 'domains/routine/constants';
import { routineNameSchema } from 'domains/routine/ids';
import { RoutineFilter } from '@web-app/domains/routine/components';
import { useRoutines } from '@web-app/domains/routine/queries';
import { RunsList } from '@web-app/domains/run/components';
import { RunRetentionMenu } from '@web-app/domains/settings/components';
import { useTabSearchParam } from '@web-app/hooks';
import { DocumentTitle } from '@web-app/layout';
import { NEW_RUN_PATH } from '@web-app/paths';
import { QueryErrorBoundary } from '@web-app/query-boundary';

interface RunsHeaderProps {
  filter?: ReactNode;
}

function RunsHeader({ filter }: RunsHeaderProps) {
  return (
    <PageHeader.Root
      title="Runs"
      aside={
        <HStack align="center" gap="2" className="min-w-0 max-sm:contents">
          {filter && <Box className="min-w-0 max-sm:order-last max-sm:w-full">{filter}</Box>}
          <HStack align="center" gap="2">
            <RunRetentionMenu />
            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <Button asChild variant="soft" size="icon-medium" tapArea="around">
                  <Link to={NEW_RUN_PATH} aria-label="New run">
                    <Icon icon={Plus} size="sm" />
                  </Link>
                </Button>
              </Tooltip.Trigger>
              <Tooltip.Content>New run</Tooltip.Content>
            </Tooltip.Root>
          </HStack>
        </HStack>
      }
    />
  );
}

function RunsContent() {
  const { data: routines } = useRoutines();
  const [routine, setRoutine] = useTabSearchParam<string>(
    [ALL_ROUTINES, ...routines.map(({ name }) => name)],
    'routine',
  );
  return (
    <>
      <RunsHeader
        filter={
          <RoutineFilter routines={routines} routine={routine} onRoutineChange={setRoutine} />
        }
      />
      <RunsList
        routine={routine === ALL_ROUTINES ? null : routineNameSchema.parse(routine)}
        latestRun={null}
        hasRoutineColumn={routine === ALL_ROUTINES}
      />
    </>
  );
}

export function RunsPage() {
  return (
    <Box>
      <DocumentTitle title="Runs" />
      <QueryErrorBoundary
        renderError={error => (
          <>
            <RunsHeader />
            <ErrorState message={error.message} />
          </>
        )}
      >
        <RunsContent />
      </QueryErrorBoundary>
    </Box>
  );
}
