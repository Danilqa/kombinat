import { useRef, type RefObject } from 'react';
import { useLocation, useParams } from 'react-router';
import { isMatching, P } from 'ts-pattern';
import {
  Card,
  ErrorState,
  LoadingState,
  Markdown,
  PageHeader,
  SectionHeader,
  Tabs,
} from 'design-system';
import { Text, Box, HStack } from 'design-system/primitives';
import { checkHasAccount } from 'domains/agent/utils';
import { checkHasSeveralAccounts } from 'domains/daemon/utils';
import { routineNameSchema, type RoutineName } from 'domains/routine/ids';
import type { RoutineDetail } from 'domains/routine/types';
import { checkHasWebhookOrPoll } from 'domains/routine/utils';
import { useDaemonStatus } from '@web-app/domains/daemon/queries';
import { RoutineMetricsSection } from '@web-app/domains/insights/components';
import { NotifyMenu } from '@web-app/domains/inbox/components';
import {
  AddedRoutineNotice,
  ChainSection,
  ChangePromptMenuItem,
  MemoryPanel,
  OneTimeRunsTable,
  QueuedRunsSection,
  RoutineBadges,
  RoutineDetailList,
  RunNowButton,
  WebhookQueueButton,
} from '@web-app/domains/routine/components';
import { useRoutine } from '@web-app/domains/routine/queries';
import { useRuns } from '@web-app/domains/run/queries';
import { RunsList, TokenUsageSection } from '@web-app/domains/run/components';
import { SkipsTable } from '@web-app/domains/scheduler/components';
import { WebhookCallsList } from '@web-app/domains/webhook/components';
import { useTabSearchParam } from '@web-app/hooks';
import { Breadcrumbs, DocumentTitle } from '@web-app/layout';
import { ROUTINES_PATH } from '@web-app/paths';

interface OneTimeRunsNoteProps {
  count: number;
}

// Phones drop the middle, so the note stays on the heading's line.
function OneTimeRunsNote({ count }: OneTimeRunsNoteProps) {
  return (
    <SectionHeader.Aside>
      {count} {count === 1 ? 'run' : 'runs'},{' '}
      <Text className="max-sm:hidden">kept on this machine, </Text>
      not in git
    </SectionHeader.Aside>
  );
}

interface RoutineHeaderProps {
  name: RoutineName;
  routine: RoutineDetail | undefined;
}

// The title comes from the route, so the page has its heading while loading and on errors too.
function RoutineHeader({ name, routine }: RoutineHeaderProps) {
  return (
    <Box as="header" className="mb-6 min-w-0 space-y-3">
      <Box className="space-y-1">
        <PageHeader.Title>{name}</PageHeader.Title>
        {routine?.description && (
          <Text as="p" variant="body" tone="secondary" className="max-w-3xl">
            {routine.description}
          </Text>
        )}
      </Box>
      {routine && <RoutineBadges routine={routine} />}
    </Box>
  );
}

interface RoutineViewProps {
  routine: RoutineDetail;
  runNowRef: RefObject<HTMLButtonElement | null>;
}

function RoutineView({ routine, runNowRef }: RoutineViewProps) {
  const runs = useRuns(routine.name, { latestRun: routine.lastRun });
  const { data: status } = useDaemonStatus();
  const hasAccount =
    checkHasAccount(routine.agent) &&
    (routine.account !== null || (status !== undefined && checkHasSeveralAccounts(status)));
  const memory = routine.memoryNotes;
  const hasWebhookOrPoll = checkHasWebhookOrPoll(routine);
  const [tab, setTab] = useTabSearchParam([
    'runs',
    'prompt',
    ...(memory === null ? [] : ['memory' as const]),
    ...(hasWebhookOrPoll ? ['webhooks' as const] : []),
  ]);
  return (
    <Box className="space-y-10">
      <Card.Root>
        <RoutineDetailList
          routine={routine}
          hasAccount={hasAccount}
          nextRoutines={routine.chain.filter(link => link.startsAfter === routine.name)}
        />
      </Card.Root>
      {routine.metrics.length > 0 && (
        <RoutineMetricsSection routine={routine.name} names={routine.metrics} />
      )}
      {routine.chain.length > 0 && <ChainSection routine={routine.name} chain={routine.chain} />}
      {routine.tokenUsage && <TokenUsageSection usage={routine.tokenUsage} />}
      <Tabs.Root value={tab} onValueChange={setTab} className="gap-4">
        {/* Four tabs with long counts are wider than a phone, so the last one wraps. */}
        <Tabs.List className="flex-wrap">
          <Tabs.Trigger value="runs">
            Runs
            {runs.data && (
              <Text tone="secondary" isNumeric>
                {runs.data.total}
              </Text>
            )}
          </Tabs.Trigger>
          <Tabs.Trigger value="prompt">Prompt</Tabs.Trigger>
          {memory !== null && <Tabs.Trigger value="memory">Memory</Tabs.Trigger>}
          {hasWebhookOrPoll && (
            <Tabs.Trigger value="webhooks">
              Webhooks
              <Text tone="secondary" isNumeric>
                {routine.webhookCalls.length}
              </Text>
            </Tabs.Trigger>
          )}
        </Tabs.List>
        <Tabs.Content value="runs" className="space-y-10">
          <QueuedRunsSection
            routine={routine.name}
            queuedRuns={routine.queuedRuns}
            runNowRef={runNowRef}
          />
          {routine.oneTimeRuns.length > 0 && (
            <Box as="section">
              <SectionHeader.Root aside={<OneTimeRunsNote count={routine.oneTimeRuns.length} />}>
                Scheduled once
              </SectionHeader.Root>
              <Card.Root className="overflow-visible">
                <OneTimeRunsTable
                  routine={routine.name}
                  oneTimeRuns={routine.oneTimeRuns}
                  runNowRef={runNowRef}
                />
              </Card.Root>
            </Box>
          )}
          <RunsList runs={runs} hasRoutineColumn={false} />
          {routine.skips.length > 0 && (
            <Box as="section">
              <SectionHeader.Root
                aside={<SectionHeader.Aside>{routine.skips.length} skipped</SectionHeader.Aside>}
              >
                Skipped runs
              </SectionHeader.Root>
              <Card.Root className="overflow-visible">
                <SkipsTable skips={routine.skips} />
              </Card.Root>
            </Box>
          )}
        </Tabs.Content>
        <Tabs.Content value="prompt">
          <Card.Root padding="large">
            <Markdown source={routine.prompt} minHeadingLevel={2} />
          </Card.Root>
        </Tabs.Content>
        {memory !== null && (
          // Kept mounted, so long notes render once in the background and the tab opens at once.
          <Tabs.Content value="memory" forceMount className="data-[state=inactive]:hidden">
            <MemoryPanel
              routine={routine.name}
              memory={memory}
              lastRunId={routine.lastRun?.id ?? null}
              isRunning={routine.running}
            />
          </Tabs.Content>
        )}
        {hasWebhookOrPoll && (
          <Tabs.Content value="webhooks">
            <Card.Root>
              <WebhookCallsList
                routine={routine.name}
                calls={routine.webhookCalls}
                hasWebhook={routine.webhook}
              />
            </Card.Root>
          </Tabs.Content>
        )}
      </Tabs.Root>
    </Box>
  );
}

export function RoutinePage() {
  const name = routineNameSchema.parse(useParams<'name'>().name ?? '');
  const runNowRef = useRef<HTMLButtonElement>(null);
  const state: unknown = useLocation().state;
  const addedFile = isMatching({ addedFile: P.string }, state) ? state.addedFile : null;
  const { data, error, isPending } = useRoutine(name, { isPolling: true });

  return (
    <Box>
      <DocumentTitle title={name} />
      <Breadcrumbs
        crumbs={[{ label: 'Routines', to: ROUTINES_PATH }]}
        aside={
          data && (
            <HStack align="center" gap="2" className="min-w-0">
              <WebhookQueueButton routine={data.name} count={data.queuedWebhooks} />
              <NotifyMenu routine={data.name} />
              <RunNowButton
                ref={runNowRef}
                routine={data.name}
                runs={data.runs}
                isRunning={data.running}
                menu={<ChangePromptMenuItem routine={data.name} />}
              />
            </HStack>
          )
        }
      />
      <RoutineHeader name={name} routine={data} />
      {addedFile !== null && <AddedRoutineNotice file={addedFile} />}
      {error && <ErrorState message={error.message} />}
      {isPending && <LoadingState />}
      {data && <RoutineView routine={data} runNowRef={runNowRef} />}
    </Box>
  );
}
