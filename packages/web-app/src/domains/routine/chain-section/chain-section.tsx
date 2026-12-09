import { useId } from 'react';
import { ArrowDown, ArrowRight, ChevronDown } from 'lucide-react';
import { Card, Icon, SectionHeader, cn } from 'design-system';
import { Box, HStack, Text, VStack } from 'design-system/primitives';
import type { RoutineName } from 'domains/routine/ids';
import type { ChainLink } from 'domains/routine/types';
import { formatChainRunsSummary, listChainLoops } from 'domains/routine/utils';
import { getChainConditionLabel } from 'domains/run/outcome';
import { useStoredBoolean } from '@web-app/hooks';
import { ChainNode } from './chain-node';
import { ChainRunRow } from './chain-run-row';

const namesFormatter = new Intl.ListFormat('en', { type: 'conjunction' });

const LAST_RUNS_OPEN_KEY = 'kombinat:routine:chain-runs-open';

interface ChainStepProps {
  link: ChainLink;
  previous: ChainLink | undefined;
}

// A phone stacks the routines and points the arrows down. A step that does not follow the routine
// it starts after, as on a second branch, names that routine.
function ChainStep({ link, previous }: ChainStepProps) {
  if (link.startsWhen === null || link.startsAfter === null) return null;
  const subject = link.startsAfter === previous?.name ? 'it' : link.startsAfter;
  return (
    <HStack
      as="span"
      variant="body-sm"
      tone="muted"
      align="center"
      gap="1.5"
      className="shrink-0 px-3 sm:flex-col sm:gap-0.5 sm:px-1"
    >
      <Icon icon={ArrowDown} size="sm" className="sm:hidden" />
      <Icon icon={ArrowRight} size="sm" className="max-sm:hidden" />
      {getChainConditionLabel(link.startsWhen, subject)}
    </HStack>
  );
}

interface ChainSectionProps {
  routine: RoutineName;
  chain: ChainLink[];
}

export function ChainSection({ routine, chain }: ChainSectionProps) {
  const lastRunsId = useId();
  const lastRunsPanelId = useId();
  const [isLastRunsOpen, setIsLastRunsOpen] = useStoredBoolean(LAST_RUNS_OPEN_KEY, false);
  const [loop] = listChainLoops(chain);
  return (
    <Box as="section">
      <SectionHeader.Root
        aside={<SectionHeader.Aside>{chain.length} routines</SectionHeader.Aside>}
      >
        Chain
      </SectionHeader.Root>
      <Card.Root>
        <VStack
          aria-label="Routines in the order they start"
          as="ol"
          gap="2"
          className="p-4 sm:flex-row sm:flex-wrap sm:items-center"
        >
          {chain.map((link, index) => (
            <VStack key={link.name} as="li" gap="2" className="min-w-0 sm:flex-row sm:items-center">
              {index > 0 && <ChainStep link={link} previous={chain[index - 1]} />}
              <ChainNode link={link} current={routine} />
            </VStack>
          ))}
        </VStack>
        <Box borderSide="top" border="faint">
          <HStack
            variant="body-sm"
            tone="muted"
            align="center"
            gap="2"
            className={cn('min-w-0 px-4', isLastRunsOpen ? 'pt-3' : 'py-3')}
          >
            <Text id={lastRunsId} as="h3" className="shrink-0">
              <HStack
                type="button"
                aria-expanded={isLastRunsOpen}
                aria-controls={lastRunsPanelId}
                onClick={() => setIsLastRunsOpen(!isLastRunsOpen)}
                as="button"
                radius="sm"
                hoverTone="fg"
                align="center"
                gap="1.5"
                className="group tap-area cursor-pointer transition-colors"
              >
                Last runs
                <Icon
                  icon={ChevronDown}
                  size="md"
                  hoverTone="fg"
                  className={cn(
                    'transition-[rotate,color] duration-md ease-out-quint',
                    isLastRunsOpen && 'rotate-180',
                  )}
                />
              </HStack>
            </Text>
            {!isLastRunsOpen && (
              <Text className="ml-auto truncate pl-2">{formatChainRunsSummary(chain)}</Text>
            )}
          </HStack>
          {isLastRunsOpen && (
            <Box id={lastRunsPanelId} className="animate-in duration-md fade-in">
              <Box as="ul" aria-labelledby={lastRunsId}>
                {chain.map(link => (
                  <ChainRunRow key={link.name} link={link} />
                ))}
              </Box>
              {!loop && (
                <Text as="p" variant="body-sm" tone="muted" className="px-4 pb-3">
                  Each run gets the result of the run before it, below its prompt.
                </Text>
              )}
            </Box>
          )}
          {loop && (
            <Text as="p" variant="body-sm" tone="negative" className="px-4 pb-3">
              {namesFormatter.format(loop)} start after each other in a loop. None of them starts
              this way until you remove startsAfter from one of them.
            </Text>
          )}
        </Box>
      </Card.Root>
    </Box>
  );
}
