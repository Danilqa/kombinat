import { match } from 'ts-pattern';
import type { StatusDotTone } from 'design-system';
import { Box } from 'design-system/primitives';
import type { InboxGroup, InboxSection as InboxSectionData } from 'domains/inbox/types';
import { getInboxGroupLabel } from 'domains/inbox/groups';
import { checkHasRunFailed } from 'domains/run/status';
import type { RunRecord } from 'domains/run/types';
import { RunRow } from '@web-app/domains/run/components';
import { InboxSectionHeader } from './inbox-section-header';

interface RowAppearance {
  tone: StatusDotTone;
  hasStatusBadge: boolean;
}

function getRowAppearance(group: InboxGroup, run: RunRecord): RowAppearance {
  return match(group)
    .with('needs_look', (): RowAppearance => ({
      tone: checkHasRunFailed(run) ? 'negative' : 'warning',
      hasStatusBadge: true,
    }))
    .with('findings', (): RowAppearance => ({ tone: 'info', hasStatusBadge: false }))
    .with('quiet', (): RowAppearance => ({ tone: 'ghost', hasStatusBadge: false }))
    .exhaustive();
}

interface InboxRunRowProps {
  run: RunRecord;
  group: InboxGroup;
  onClick: () => void;
}

function InboxRunRow({ run, group, onClick }: InboxRunRowProps) {
  const appearance = getRowAppearance(group, run);
  return (
    <RunRow
      run={run}
      dotTone={appearance.tone}
      hasStatusBadge={appearance.hasStatusBadge}
      hasBlockedBadge
      isNarrow
      onClick={onClick}
    />
  );
}

interface InboxSectionProps {
  section: InboxSectionData;
  onRunClick: () => void;
}

export function InboxSection({ section: { group, runs }, onRunClick }: InboxSectionProps) {
  const label = getInboxGroupLabel(group);
  return (
    <Box as="section" aria-label={label}>
      <InboxSectionHeader label={label} count={runs.length} />
      <Box as="ul" divider="default">
        {runs.map(run => (
          <InboxRunRow
            key={`${run.routine}/${run.id}`}
            run={run}
            group={group}
            onClick={onRunClick}
          />
        ))}
      </Box>
    </Box>
  );
}
