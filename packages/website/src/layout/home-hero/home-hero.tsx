import { ArrowDown, ArrowRight } from 'lucide-react';
import type { MouseEvent } from 'react';
import { Link } from 'react-router';
import { Button, Icon, checkPrefersReducedMotion } from 'design-system';
import { Box, HStack, Text, VStack } from 'design-system/primitives';
import { ROUTINES_PATH } from 'web-app/paths';
import { GET_STARTED_ID } from '../get-started';
import { HomeDiagram } from './home-diagram';
import { RotatingTitle } from './rotating-title';

function scrollToGetStarted(event: MouseEvent<HTMLAnchorElement>) {
  const section = document.getElementById(GET_STARTED_ID);
  if (section === null) return;
  event.preventDefault();
  section.scrollIntoView({ behavior: checkPrefersReducedMotion() ? 'auto' : 'smooth' });
}

export function HomeHero() {
  return (
    <VStack align="center" gap="10" className="pt-6 pb-10 sm:pt-12">
      <VStack align="center" gap="4" className="max-w-5xl text-center">
        <RotatingTitle />
        <Text variant="body" tone="secondary" className="max-w-xl text-balance">
          Kombinat runs markdown routines with Claude Code, Codex or any CLI on your own machine: at
          a time, when something new appears, or when another app calls.
        </Text>
        <HStack align="center" gap="2" isWrapping className="mt-2 justify-center">
          <Button asChild size="large">
            <a href={`#${GET_STARTED_ID}`} onClick={scrollToGetStarted}>
              Get started
              <Icon icon={ArrowDown} size="sm" />
            </a>
          </Button>
          <Button asChild size="large" variant="secondary" isGlass>
            <Link to={ROUTINES_PATH}>
              Play with demo
              <Icon icon={ArrowRight} size="sm" nudge="right" />
            </Link>
          </Button>
        </HStack>
      </VStack>
      <Box className="w-full">
        <HomeDiagram />
      </Box>
    </VStack>
  );
}
