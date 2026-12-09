import { match } from 'ts-pattern';
import { Card, SectionHeader, type StatusDotTone } from 'design-system';
import { Box } from 'design-system/primitives';
import type { InboxGroup, InboxSection as InboxSectionData } from 'domains/inbox/types';
import { getInboxGroupLabel } from 'domains/inbox/groups';
import { RunRow } from '@web-app/domains/run/components';

interface RowAppearance {
  tone: StatusDotTone;
  hasStatusBadge: boolean;
}

function getRowAppearance(group: InboxGroup): RowAppearance {
  return match(group)
    .with('needs_look', (): RowAppearance => ({ tone: 'negative', hasStatusBadge: true }))
    .with('findings', (): RowAppearance => ({ tone: 'info', hasStatusBadge: false }))
    .with('quiet', (): RowAppearance => ({ tone: 'ghost', hasStatusBadge: false }))
    .exhaustive();
}

interface InboxSectionProps {
  section: InboxSectionData;
}

export function InboxSection({ section: { group, runs } }: InboxSectionProps) {
  const label = getInboxGroupLabel(group);
  const appearance = getRowAppearance(group);
  return (
    <Box as="section" aria-label={label}>
      <SectionHeader.Root aside={<SectionHeader.Aside>{runs.length}</SectionHeader.Aside>}>
        {label}
      </SectionHeader.Root>
      <Card.Root>
        <Box as="ul" divider="default">
          {runs.map(run => (
            <RunRow
              key={`${run.routine}/${run.id}`}
              run={run}
              dotTone={appearance.tone}
              hasStatusBadge={appearance.hasStatusBadge}
              hasBlockedBadge
            />
          ))}
        </Box>
      </Card.Root>
    </Box>
  );
}
