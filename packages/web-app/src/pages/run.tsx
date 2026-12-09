import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocation, useParams } from 'react-router';
import { isMatching, P } from 'ts-pattern';
import { Button, Card, ErrorState, LoadingState, PageHeader, Separator, Tabs } from 'design-system';
import { Text, HStack, Box } from 'design-system/primitives';
import { routineNameSchema } from 'domains/routine/ids';
import { runIdSchema } from 'domains/run/ids';
import { checkIsRunActive } from 'domains/run/status';
import type { RunWithTranscript } from 'domains/run/types';
import { getCheckoutCwd } from 'domains/run/worktree';
import type { Transcript } from 'domains/transcript/types';
import { useMarkRunsRead } from '@web-app/domains/inbox/queries';
import {
  BlockedActionsCard,
  BlockedBadge,
  RetryCard,
  RunChat,
  RunDetailList,
  RunMetricsSection,
  RunOutput,
  RunShareMenu,
  RunSharePanel,
  RunStatusBadge,
  UsageLimitCard,
  WorktreeCard,
} from '@web-app/domains/run/components';
import { useRun } from '@web-app/domains/run/queries';
import { useTabSearchParam } from '@web-app/hooks';
import { Breadcrumbs, DocumentTitle } from '@web-app/layout';
import { RUNS_PATH, getRoutinePath } from '@web-app/paths';

const TABS = ['information', 'transcript'] as const;

function getAgentCwd(transcript: Transcript): string | null {
  const init = transcript.items.find(item => isMatching({ kind: 'init' }, item));
  return isMatching({ kind: 'init', cwd: P.string }, init) ? init.cwd : null;
}

interface RunViewProps extends RunWithTranscript {}

function RunView({ run, transcript }: RunViewProps) {
  const hasOutput = Boolean(run.error) || Boolean(run.resultText);
  const [tab, setTab] = useTabSearchParam(TABS);
  const [searchValue, setSearchValue] = useState<string | null>(null);
  const isSearchOpen = searchValue !== null;
  const searchButtonRef = useRef<HTMLButtonElement>(null);
  const canSearch = isMatching('transcript', tab) && transcript.items.length > 0;

  function handleTabChange(value: string) {
    setTab(value);
    setSearchValue(null);
  }

  function handleSearchClose() {
    setSearchValue(null);
    searchButtonRef.current?.focus();
  }

  return (
    <Tabs.Root value={tab} onValueChange={handleTabChange} className="gap-4">
      <HStack align="center" justify="between" gap="2">
        <Tabs.List>
          <Tabs.Trigger value="information">Information</Tabs.Trigger>
          <Tabs.Trigger value="transcript">
            Transcript & chat
            <Text tone="secondary" isNumeric>
              {transcript.eventCount}
            </Text>
          </Tabs.Trigger>
        </Tabs.List>
        {canSearch && (
          <Button
            ref={searchButtonRef}
            variant="tertiary"
            size="icon-small"
            phoneSize="large"
            className="max-sm:-my-0.5"
            isActive={isSearchOpen}
            aria-expanded={isSearchOpen}
            onClick={() => (isSearchOpen ? handleSearchClose() : setSearchValue(''))}
          >
            <Search aria-hidden="true" />
            <Text className="sr-only">Search the transcript</Text>
          </Button>
        )}
      </HStack>
      <Tabs.Content value="information" className="space-y-10">
        <Card.Root>
          <RunDetailList run={run} />
          {hasOutput && (
            <>
              <Separator />
              <RunOutput run={run} />
            </>
          )}
        </Card.Root>
        {run.metrics !== null && <RunMetricsSection metrics={run.metrics} />}
      </Tabs.Content>
      {/* A long transcript freezes the page while it fades in, so it shows at once. */}
      <Tabs.Content value="transcript" className="data-[state=active]:animate-none">
        <RunChat
          run={run}
          transcript={transcript}
          searchValue={searchValue}
          onSearchValueChange={setSearchValue}
          onSearchClose={handleSearchClose}
        />
      </Tabs.Content>
    </Tabs.Root>
  );
}

export function RunPage() {
  const params = useParams<'routine' | 'id'>();
  const routine = routineNameSchema.parse(params.routine ?? '');
  const id = runIdSchema.parse(params.id ?? '');
  const isStarting = isMatching({ isStarting: true }, useLocation().state);
  const [, setTab] = useTabSearchParam(TABS);
  const { data, error, isPending } = useRun(routine, id, { isStarting });
  const { mutate: markRunsRead } = useMarkRunsRead();
  const isFinished = data !== undefined && !checkIsRunActive(data.run);
  const [isSharing, setIsSharing] = useState(false);
  const shareButtonRef = useRef<HTMLButtonElement>(null);
  const sharePanelRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (isFinished) markRunsRead([{ routine, id }]);
  }, [isFinished, routine, id, markRunsRead]);
  useEffect(() => {
    if (isSharing) sharePanelRef.current?.focus();
  }, [isSharing]);

  function openSharePanel() {
    if (isSharing) sharePanelRef.current?.focus();
    else setIsSharing(true);
  }

  function closeSharePanel() {
    setIsSharing(false);
    shareButtonRef.current?.focus();
  }

  return (
    <Box>
      <DocumentTitle title={`${routine} run ${id}`} />
      <Breadcrumbs
        crumbs={[
          { label: 'Runs', to: RUNS_PATH },
          { label: routine, to: getRoutinePath(routine) },
        ]}
        aside={
          data && <RunShareMenu ref={shareButtonRef} run={data.run} onExport={openSharePanel} />
        }
      />
      {/* The title comes from the route, so the page has its heading while loading and on errors too. */}
      <HStack as="header" isWrapping align="center" gap="3" className="mb-6 max-w-full">
        <PageHeader.Title isMono className="max-w-full">
          {id}
        </PageHeader.Title>
        {data && <RunStatusBadge run={data.run} />}
        {data && data.run.blockedActions.length > 0 && (
          <BlockedBadge count={data.run.blockedActions.length} />
        )}
      </HStack>
      {data && isSharing && (
        <RunSharePanel
          ref={sharePanelRef}
          run={data.run}
          transcript={data.transcript}
          onClose={closeSharePanel}
        />
      )}
      {error && <ErrorState message={error.message} />}
      {isPending && <LoadingState />}
      {data && data.run.usageLimit !== null && (
        <UsageLimitCard
          key={data.run.usageLimit.stoppedAt}
          run={data.run}
          wait={data.run.usageLimit}
        />
      )}
      {data && data.run.retry !== null && (
        <RetryCard key={data.run.retry.stoppedAt} run={data.run} retry={data.run.retry} />
      )}
      {data && data.run.blockedActions.length > 0 && (
        <BlockedActionsCard
          run={data.run}
          cwd={
            data.run.worktree === null
              ? getAgentCwd(data.transcript)
              : getCheckoutCwd(data.run.worktree)
          }
          onAllowed={() => setTab('transcript')}
        />
      )}
      {data && data.run.worktree !== null && (
        <WorktreeCard run={data.run} worktree={data.run.worktree} />
      )}
      {data && <RunView run={data.run} transcript={data.transcript} />}
    </Box>
  );
}
