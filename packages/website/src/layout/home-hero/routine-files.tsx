import { Box, HStack, Text } from 'design-system/primitives';
import { ROUTINE_FILES } from './data';
import { Flash } from './stage';

const STAGGER = 0.12;

interface RoutineFilesProps {
  delay: number;
}

// The routines the agents run, each lighting up in turn once the beams reach the agents.
export function RoutineFiles({ delay }: RoutineFilesProps) {
  return (
    <HStack isWrapping gap="2" className="justify-center px-4 lg:px-0">
      {ROUTINE_FILES.map((file, index) => (
        <Box
          key={file}
          className="relative overflow-hidden rounded-full border border-line bg-glass px-3 py-1 backdrop-blur-md"
        >
          <Flash delay={delay + index * STAGGER} className="rounded-full bg-hover" />
          <Text variant="caption" font="mono" tone="secondary" className="relative">
            {file}
          </Text>
        </Box>
      ))}
    </HStack>
  );
}
