import { Card, SectionHeader } from 'design-system';
import { Box } from 'design-system/primitives';
import type { Skip } from 'domains/scheduler/types';
import { SkipsTable } from './skips-table';

interface SkipsSectionProps {
  skips: Skip[];
}

export function SkipsSection({ skips }: SkipsSectionProps) {
  if (skips.length === 0) return null;
  return (
    <Box as="section">
      <SectionHeader.Root aside={<SectionHeader.Aside>{skips.length} skipped</SectionHeader.Aside>}>
        Skipped runs
      </SectionHeader.Root>
      <Card.Root surface="sunken" className="overflow-visible">
        <SkipsTable skips={skips} />
      </Card.Root>
    </Box>
  );
}
