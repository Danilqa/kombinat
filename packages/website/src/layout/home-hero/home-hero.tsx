import { ArrowRight } from 'lucide-react';
import type { ComponentProps } from 'react';
import { Link } from 'react-router';
import { Button, Icon } from 'design-system';
import { Box, HStack, Text, VStack } from 'design-system/primitives';
import { ROUTINES_PATH } from 'web-app/paths';
import { REPO_URL } from '../../constants';
import { HomeDiagram } from './home-diagram';

interface ExternalLinkProps extends ComponentProps<'a'> {
  href: string;
}

function ExternalLink({ href, children, ...props }: ExternalLinkProps) {
  return (
    <a href={href} target="_blank" rel="noreferrer" {...props}>
      {children}
    </a>
  );
}

export function HomeHero() {
  return (
    <VStack align="center" gap="10" className="pt-6 pb-10 sm:pt-12">
      <VStack align="center" gap="4" className="max-w-4xl text-center">
        <Text variant="eyebrow" tone="muted">
          Routines for AI agents
        </Text>
        <Text
          as="h1"
          className="animate-title-flow bg-brand-flow bg-size-[200%_100%] bg-clip-text pb-1 text-hero text-transparent"
        >
          Your agents, on a schedule
        </Text>
        <Text variant="body" tone="secondary" className="max-w-xl text-balance">
          Kombinat runs markdown routines with Claude Code, Codex or any CLI on your own machine: at
          a time, when something new appears, or when another app calls.
        </Text>
        <HStack align="center" gap="2" isWrapping className="mt-2 justify-center">
          <Button asChild>
            <Link to={ROUTINES_PATH}>
              Open the demo
              <Icon icon={ArrowRight} size="sm" nudge="right" />
            </Link>
          </Button>
          <Button asChild variant="secondary" isGlass>
            <ExternalLink href={REPO_URL}>View on GitHub</ExternalLink>
          </Button>
        </HStack>
      </VStack>
      <Box className="w-full">
        <HomeDiagram />
      </Box>
    </VStack>
  );
}
