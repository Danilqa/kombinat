import { useRef, type ReactNode, type RefObject } from 'react';
import { useLocation, useParams } from 'react-router';
import { isMatching, P } from 'ts-pattern';
import { Card, ErrorState, Markdown, Tabs, useKeptTabsPosition } from 'design-system';
import { Text, Box, HStack } from 'design-system/primitives';
import { listNextRoutines } from 'domains/routine/chain';
import { routineNameSchema, type RoutineName } from 'domains/routine/ids';
import type { RoutineDetail } from 'domains/routine/types';
import { checkHasWebhookOrPoll, checkShowsAccount } from 'domains/routine/utils';
import { useDaemonStatus } from '@web-app/domains/daemon/queries';
import { RoutineMetricsSection } from '@web-app/domains/insights/components';
import { NotifyMenu } from '@web-app/domains/inbox/components';
import {
  AddedRoutineNotice,
  ChainSection,
  ChangePromptMenuItem,
  MemoryPanel,
  OneTimeRunsSection,
  RoutineDetailList,
  RoutineHeader,
  RoutineQueue,
  RunNowButton,
} from '@web-app/domains/routine/components';
import { useRoutine } from '@web-app/domains/routine/queries';
import { RunsList, RunsTotal, TokenUsageSection } from '@web-app/domains/run/components';
import { SkipsSection } from '@web-app/domains/scheduler/components';
import { WebhookCallsList } from '@web-app/domains/webhook/components';
import { useTabSearchParam } from '@web-app/hooks';
import { Breadcrumbs, DocumentTitle } from '@web-app/layout';
import { ROUTINES_PATH } from '@web-app/paths';
import { QueryErrorBoundary } from '@web-app/query-boundary';

interface RoutineViewProps {
  routine: RoutineDetail;
  runNowRef: RefObject<HTMLButtonElement | null>;
}

function RoutineView({ routine, runNowRef }: RoutineViewProps) {
  const { data: status } = useDaemonStatus();
  const hasAccount = checkShowsAccount(routine, status);
  const memory = routine.memoryNotes;
  const hasWebhookOrPoll = checkHasWebhookOrPoll(routine);
  const [tab, setTab] = useTabSearchParam([
    'runs',
    'queue',
    'prompt',
    ...(memory === null ? [] : ['memory' as const]),
    ...(hasWebhookOrPoll ? ['webhooks' as const] : []),
  ]);
  const [tabsRef, changeTab] = useKeptTabsPosition<HTMLDivElement>(setTab);
  return (
    <Box className="space-y-10">
      <Card.Root>
        <RoutineDetailList
          routine={routine}
          hasAccount={hasAccount}
          nextRoutines={listNextRoutines(routine.chain, routine.name)}
        />
      </Card.Root>
      {routine.metrics.length > 0 && (
        <RoutineMetricsSection routine={routine.name} names={routine.metrics} />
      )}
      {routine.chain.length > 0 && <ChainSection routine={routine.name} chain={routine.chain} />}
      {routine.tokenUsage && <TokenUsageSection usage={routine.tokenUsage} />}
      <Tabs.Root ref={tabsRef} value={tab} onValueChange={changeTab} className="gap-4">
        {/* Five tabs with long counts are wider than a phone, so the last ones wrap. */}
        <Tabs.List className="flex-wrap">
          <Tabs.Trigger value="runs">
            Runs
            <RunsTotal routine={routine.name} />
          </Tabs.Trigger>
          <Tabs.Trigger value="queue">
            Queue
            <Text tone="secondary" isNumeric>
              {routine.queue.length}
            </Text>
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
        {/* Kept mounted, so the runs come back as they were, at the same height and scroll. */}
        <Tabs.Content value="runs" isKeptMounted className="space-y-10">
          <OneTimeRunsSection
            routine={routine.name}
            oneTimeRuns={routine.oneTimeRuns}
            runNowRef={runNowRef}
          />
          <RunsList routine={routine.name} latestRun={routine.lastRun} hasRoutineColumn={false} />
          <SkipsSection skips={routine.skips} />
        </Tabs.Content>
        <Tabs.Content value="queue">
          <RoutineQueue routine={routine} runNowRef={runNowRef} />
        </Tabs.Content>
        <Tabs.Content value="prompt">
          <Card.Root padding="large">
            <Markdown source={routine.prompt} minHeadingLevel={2} />
          </Card.Root>
        </Tabs.Content>
        {memory !== null && (
          // Kept mounted, so long notes render once in the background and the tab opens at once.
          <Tabs.Content value="memory" isKeptMounted isPrerendered>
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

interface RoutineFrameProps {
  name: RoutineName;
  routine?: RoutineDetail;
  addedFile: string | null;
  aside?: ReactNode;
  children: ReactNode;
}

function RoutineFrame({ name, routine, addedFile, aside, children }: RoutineFrameProps) {
  return (
    <>
      <Breadcrumbs crumbs={[{ label: 'Routines', to: ROUTINES_PATH }]} aside={aside} />
      <RoutineHeader name={name} routine={routine} />
      {addedFile !== null && <AddedRoutineNotice file={addedFile} />}
      {children}
    </>
  );
}

interface RoutineContentProps extends Pick<RoutineFrameProps, 'name' | 'addedFile'> {}

function RoutineContent({ name, addedFile }: RoutineContentProps) {
  const runNowRef = useRef<HTMLButtonElement>(null);
  const { data, error } = useRoutine(name, { isPolling: true });
  return (
    <RoutineFrame
      name={name}
      routine={data}
      addedFile={addedFile}
      aside={
        <HStack align="center" gap="2" className="min-w-0">
          <NotifyMenu routine={data.name} />
          <RunNowButton
            ref={runNowRef}
            routine={data.name}
            runs={data.runs}
            isRunning={data.running}
            menu={<ChangePromptMenuItem routine={data.name} />}
          />
        </HStack>
      }
    >
      {error && <ErrorState message={error.message} />}
      <RoutineView routine={data} runNowRef={runNowRef} />
    </RoutineFrame>
  );
}

export function RoutinePage() {
  const name = routineNameSchema.parse(useParams<'name'>().name ?? '');
  const state: unknown = useLocation().state;
  const addedFile = isMatching({ addedFile: P.string }, state) ? state.addedFile : null;
  return (
    <Box>
      <DocumentTitle title={name} />
      <QueryErrorBoundary
        renderError={error => (
          <RoutineFrame name={name} addedFile={addedFile}>
            <ErrorState message={error.message} />
          </RoutineFrame>
        )}
      >
        <RoutineContent name={name} addedFile={addedFile} />
      </QueryErrorBoundary>
    </Box>
  );
}
