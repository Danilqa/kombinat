import { Box, Text } from 'design-system/primitives';
import { RotatingText } from './rotating-text';
import { pick } from './stage';
import { WORDS_MOTION } from './text-motions';

const TITLES = [
  '24/7 agents, written in Markdown',
  'Automations for work and life',
  'Agentic routines at any scale',
];

// The headline: one promise at a time. Screen readers and search engines get the first.
export function RotatingTitle() {
  return (
    <Text as="h1" className="text-hero">
      <Box as="span" className="sr-only">
        {pick(TITLES, 0)}
      </Box>
      <RotatingText items={TITLES} motion={WORDS_MOTION} isGradient className="text-balance" />
    </Text>
  );
}
