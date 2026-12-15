import { Plus } from 'lucide-react';
import { Link } from 'react-router';
import { Button, PageHeader, Icon } from 'design-system';
import { Box, HStack } from 'design-system/primitives';
import { RunsList, RunsTotal } from '@web-app/domains/run/components';
import { RunRetentionMenu } from '@web-app/domains/settings/components';
import { DocumentTitle } from '@web-app/layout';
import { NEW_RUN_PATH } from '@web-app/paths';

export function RunsPage() {
  return (
    <Box>
      <DocumentTitle title="Runs" />
      <PageHeader.Root
        title="Runs"
        aside={
          <HStack align="center" gap="2">
            <RunsTotal routine={null} look="label" />
            <RunRetentionMenu />
            <Button asChild size="small" tapArea="vertical">
              <Link to={NEW_RUN_PATH}>
                <Icon icon={Plus} size="sm" />
                New run
              </Link>
            </Button>
          </HStack>
        }
      />
      <RunsList routine={null} latestRun={null} hasRoutineColumn />
    </Box>
  );
}
