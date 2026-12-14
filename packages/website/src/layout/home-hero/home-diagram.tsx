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
      aria-label="Schedules, polls, webhooks and workflows start routines on your machine, where Kombinat runs them with Claude Code, Codex or any CLI"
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
