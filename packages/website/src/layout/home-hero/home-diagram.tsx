import { Box, VStack } from 'design-system/primitives';
import { OUTLETS_REACHED_S, DiagramStage } from './diagram-stage';
import { RoutineFiles } from './routine-files';
import { useInView } from './use-in-view';

export function HomeDiagram() {
  const { ref, isInView } = useInView<HTMLDivElement>();
  return (
    <VStack
      ref={ref}
      role="img"
      aria-label="Schedules, polls, webhooks and workflows start routines that Kombinat runs with Claude or Codex on your machine, in your environment and on your subscription"
      data-active={isInView || undefined}
      gap="3"
      className="group/diagram relative w-full overflow-x-clip"
    >
      <Box className="w-full">
        <DiagramStage />
      </Box>
      <RoutineFiles delay={OUTLETS_REACHED_S} />
    </VStack>
  );
}
