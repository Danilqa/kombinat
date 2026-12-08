import type { ReactNode } from 'react';
import { match } from 'ts-pattern';

import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  SectionHeader,
  Tabs,
} from 'design-system';
import type { Flow, RoutineSummary } from 'domains/routine/types';
import { listFlows } from 'domains/routine/utils';
import { FlowBoard, FlowMap } from '@web-app/domains/routine/components';
import { useRoutines } from '@web-app/domains/routine/queries';
import { useRuns } from '@web-app/domains/run/queries';
import { useTabSearchParam } from '@web-app/hooks';
import { DocumentTitle } from '@web-app/layout';

const VIEW_TABS = ['map', 'board'] as const;

interface FlowSectionProps {
  flow: Flow<RoutineSummary>;
  children: ReactNode;
}

function FlowSection({ flow, children }: FlowSectionProps) {
  return (
    <section>
      <SectionHeader.Root
        aside={<SectionHeader.Aside>{flow.steps.flat().length} routines</SectionHeader.Aside>}
      >
        {flow.start}
      </SectionHeader.Root>
      {children}
    </section>
  );
}

interface FlowMapsProps {
  flows: Flow<RoutineSummary>[];
}

function FlowMaps({ flows }: FlowMapsProps) {
  return (
    <div className="space-y-10">
      {flows.map(flow => (
        <FlowSection key={flow.start} flow={flow}>
          <FlowMap flow={flow} />
        </FlowSection>
      ))}
    </div>
  );
}

interface FlowBoardsProps {
  flows: Flow<RoutineSummary>[];
}

function FlowBoards({ flows }: FlowBoardsProps) {
  const { data, error, isPending } = useRuns(null);
  if (error) return <ErrorState message={error.message} />;
  if (isPending) return <LoadingState />;
  return (
    <div className="space-y-10">
      {flows.map(flow => (
        <FlowSection key={flow.start} flow={flow}>
          <FlowBoard flow={flow} runs={data?.runs ?? []} />
        </FlowSection>
      ))}
    </div>
  );
}

interface FlowsViewProps {
  flows: Flow<RoutineSummary>[];
  view: (typeof VIEW_TABS)[number];
}

function FlowsView({ flows, view }: FlowsViewProps) {
  if (flows.length === 0) {
    return (
      <EmptyState>
        No flows yet. A routine joins a flow when its startsAfter names another routine.
      </EmptyState>
    );
  }
  return match(view)
    .with('map', () => <FlowMaps flows={flows} />)
    .with('board', () => <FlowBoards flows={flows} />)
    .exhaustive();
}

export function FlowsPage() {
  const [view, setView] = useTabSearchParam(VIEW_TABS, 'view');
  const { data, error, isPending } = useRoutines({ isPolling: true });

  return (
    <Tabs.Root value={view} onValueChange={setView} className="gap-0">
      <DocumentTitle title="Flows" />
      <PageHeader.Root
        title="Flows"
        aside={
          <Tabs.List aria-label="View">
            <Tabs.Trigger value="map">Map</Tabs.Trigger>
            <Tabs.Trigger value="board">Board</Tabs.Trigger>
          </Tabs.List>
        }
      />
      <Tabs.Content value={view} className="min-w-0">
        {error && <ErrorState message={error.message} />}
        {isPending && <LoadingState />}
        {data && <FlowsView flows={listFlows(data)} view={view} />}
      </Tabs.Content>
    </Tabs.Root>
  );
}
