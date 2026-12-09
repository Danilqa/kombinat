import { Card, SectionHeader } from 'design-system';
import { Box } from 'design-system/primitives';
import type { InboxSection as InboxSectionData } from 'domains/inbox/types';
import { getInboxGroupLabel } from 'domains/inbox/utils';
import { InboxRunRow } from './inbox-run-row';

interface InboxSectionProps {
  section: InboxSectionData;
}

export function InboxSection({ section: { group, runs } }: InboxSectionProps) {
  const label = getInboxGroupLabel(group);
  return (
    <Box as="section" aria-label={label}>
      <SectionHeader.Root aside={<SectionHeader.Aside>{runs.length}</SectionHeader.Aside>}>
        {label}
      </SectionHeader.Root>
      <Card.Root>
        <Box as="ul" divider="default">
          {runs.map(run => (
            <InboxRunRow key={`${run.routine}/${run.id}`} run={run} group={group} />
          ))}
        </Box>
      </Card.Root>
    </Box>
  );
}
