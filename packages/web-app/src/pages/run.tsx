import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation, useParams } from 'react-router';
import { isMatching } from 'ts-pattern';
import { Collapsible, ErrorState, LoadingState, PageHeader } from 'design-system';
import { Box, HStack } from 'design-system/primitives';
import { routineNameSchema, type RoutineName } from 'domains/routine/ids';
import { runIdSchema, type RunId } from 'domains/run/ids';
import type { RunRecord } from 'domains/run/types';
import { getCheckoutCwd } from 'domains/run/worktree';
import { getAgentCwd } from 'domains/transcript/utils';
import { useMarkRunRead } from '@web-app/domains/inbox/hooks';
import {
  BlockedActionsCard,
  BlockedBadge,
  RetryCard,
  RUN_TABS,
  RunDetailList,
  RunShareMenu,
  RunSharePanel,
  RunStatusBadge,
  RunTabs,
  UsageLimitCard,
  WorktreeCard,
} from '@web-app/domains/run/components';
import { useRun } from '@web-app/domains/run/queries';
import { useRunFlowLinks } from '@web-app/domains/routine/hooks';
import { useTabSearchParam } from '@web-app/hooks';
import { Breadcrumbs, DocumentTitle } from '@web-app/layout';
import { RUNS_PATH, getRoutinePath } from '@web-app/paths';
import { QueryBoundary, QueryErrorBoundary } from '@web-app/query-boundary';

interface LinkedRunDetailListProps {
  run: RunRecord;
}

function LinkedRunDetailList({ run }: LinkedRunDetailListProps) {
  const links = useRunFlowLinks(run);
  return <RunDetailList run={run} links={links} />;
}

interface RunFrameProps {
  routine: RoutineName;
  id: RunId;
  run?: RunRecord;
  aside?: ReactNode;
  children: ReactNode;
}

function RunFrame({ routine, id, run, aside, children }: RunFrameProps) {
  return (
    <>
      <Breadcrumbs
        crumbs={[
          { label: 'Runs', to: RUNS_PATH },
          { label: routine, to: getRoutinePath(routine) },
        ]}
        aside={aside}
      />
      <HStack as="header" isWrapping align="center" gap="3" className="mb-6 max-w-full">
        <PageHeader.Title isMono className="max-w-full">
          {id}
        </PageHeader.Title>
        {run && <RunStatusBadge run={run} />}
        {run && run.blockedActions.length > 0 && <BlockedBadge count={run.blockedActions.length} />}
      </HStack>
      {children}
    </>
  );
}

interface RunContentProps extends Pick<RunFrameProps, 'routine' | 'id'> {
  isStarting: boolean;
}

function RunContent({ routine, id, isStarting }: RunContentProps) {
  const [, setTab] = useTabSearchParam(RUN_TABS);
  const { data, error } = useRun(routine, id, { isStarting, isPolling: true });
  useMarkRunRead(data.run);
  const [isSharing, setIsSharing] = useState(false);
  const shareButtonRef = useRef<HTMLButtonElement>(null);
  const sharePanelRef = useRef<HTMLElement>(null);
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
    <RunFrame
      routine={routine}
      id={id}
      run={data.run}
      aside={<RunShareMenu ref={shareButtonRef} run={data.run} onExport={openSharePanel} />}
    >
      <Collapsible.Fold isOpen={isSharing}>
        <RunSharePanel
          ref={sharePanelRef}
          run={data.run}
          transcript={data.transcript}
          onClose={closeSharePanel}
        />
      </Collapsible.Fold>
      {error && <ErrorState message={error.message} />}
      <Collapsible.Fold isOpen={data.run.usageLimit !== null}>
        {data.run.usageLimit !== null && (
          <UsageLimitCard
            key={data.run.usageLimit.stoppedAt}
            run={data.run}
            wait={data.run.usageLimit}
          />
        )}
      </Collapsible.Fold>
      <Collapsible.Fold isOpen={data.run.retry !== null}>
        {data.run.retry !== null && (
          <RetryCard key={data.run.retry.stoppedAt} run={data.run} retry={data.run.retry} />
        )}
      </Collapsible.Fold>
      <Collapsible.Fold isOpen={data.run.blockedActions.length > 0}>
        {data.run.blockedActions.length > 0 && (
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
      </Collapsible.Fold>
      {data.run.worktree !== null && <WorktreeCard run={data.run} worktree={data.run.worktree} />}
      <RunTabs
        run={data.run}
        transcript={data.transcript}
        details={
          <QueryBoundary
            fallback={<RunDetailList run={data.run} links={[]} />}
            renderError={() => <RunDetailList run={data.run} links={[]} />}
          >
            <LinkedRunDetailList run={data.run} />
          </QueryBoundary>
        }
      />
    </RunFrame>
  );
}

export function RunPage() {
  const params = useParams<'routine' | 'id'>();
  const routine = routineNameSchema.parse(params.routine ?? '');
  const id = runIdSchema.parse(params.id ?? '');
  const isStarting = isMatching({ isStarting: true }, useLocation().state);
  return (
    <Box>
      <DocumentTitle title={`${routine} run ${id}`} />
      <QueryErrorBoundary
        renderError={error => (
          <RunFrame routine={routine} id={id}>
            <ErrorState message={error.message} />
          </RunFrame>
        )}
      >
        {isStarting ? (
          <Suspense
            fallback={
              <RunFrame routine={routine} id={id}>
                <LoadingState />
              </RunFrame>
            }
          >
            <RunContent routine={routine} id={id} isStarting />
          </Suspense>
        ) : (
          <RunContent routine={routine} id={id} isStarting={false} />
        )}
      </QueryErrorBoundary>
    </Box>
  );
}
