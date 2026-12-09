import { Plus } from 'lucide-react';
import { Link } from 'react-router';
import { Button, PageHeader } from 'design-system';
import { Box, HStack } from 'design-system/primitives';
import { formatCount } from 'utils/number-format';
import { useRuns } from '@web-app/domains/run/queries';
import { RunsList } from '@web-app/domains/run/components';
import { RunRetentionMenu } from '@web-app/domains/settings/components';
import { DocumentTitle } from '@web-app/layout';
import { NEW_RUN_PATH } from '@web-app/paths';

export function RunsPage() {
  const runs = useRuns(null, { isPolling: true });

  return (
    <Box>
      <DocumentTitle title="Runs" />
      <PageHeader.Root
        title="Runs"
        aside={
          <HStack align="center" gap="2">
            {runs.data && (
              <PageHeader.Aside>{formatCount(runs.data.total, 'run')}</PageHeader.Aside>
            )}
            <RunRetentionMenu />
            <Button asChild size="small" tapArea="vertical">
              <Link to={NEW_RUN_PATH}>
                <Plus aria-hidden="true" />
                New run
              </Link>
            </Button>
          </HStack>
        }
      />
      <RunsList runs={runs} hasRoutineColumn />
    </Box>
  );
}
