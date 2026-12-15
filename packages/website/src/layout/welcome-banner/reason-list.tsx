import { Grid, HStack, Text, VStack } from 'design-system/primitives';
import { WorkerHead } from './workers';

export interface Reason {
  worker: string;
  title: string;
  text: string;
}

interface ReasonListProps {
  reasons: Reason[];
}

export function ReasonList({ reasons }: ReasonListProps) {
  return (
    <Grid as="ul" align="start" gapX="8" gapY="4" className="@lg:grid-cols-2 @4xl:grid-cols-3">
      {reasons.map(({ worker, title, text }) => (
        <HStack key={title} as="li" align="center" gap="3">
          <WorkerHead drawing={worker} />
          <VStack as="span" gap="0.5">
            <Text className="text-body font-medium text-fg">{title}</Text>
            <Text className="text-body-sm text-fg-muted max-sm:hidden">{text}</Text>
          </VStack>
        </HStack>
      ))}
    </Grid>
  );
}
