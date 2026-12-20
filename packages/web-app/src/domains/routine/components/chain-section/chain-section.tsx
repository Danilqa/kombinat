import { useId } from 'react';
import { Link } from 'react-router';
import { ArrowDown, ArrowRight, ChevronDown } from 'lucide-react';
import { Card, Collapsible, Icon, SectionHeader, cn, useStoredBoolean } from 'design-system';
import { Box, HStack, Text, VStack } from 'design-system/primitives';
import type { RoutineName } from 'domains/routine/ids';
import type { ChainLink } from 'domains/routine/types';
import {
  formatChainRunsSummary,
  getChainConditionLabel,
  listChainLoops,
} from 'domains/routine/chain';
import { getFlowPath } from '@web-app/paths';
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
      {getChainConditionLabel(link.startsWhen, { subject, hasApproval: link.approval })}
    </HStack>
  );
}

interface ChainSectionProps {
  routine: RoutineName;
  chain: ChainLink[];
}

export function ChainSection({ routine, chain }: ChainSectionProps) {
  const lastRunsId = useId();
  const [isLastRunsOpen, setIsLastRunsOpen] = useStoredBoolean(LAST_RUNS_OPEN_KEY, false);
  const [loop] = listChainLoops(chain);
  return (
    <Box as="section">
      <SectionHeader.Root
        aside={
          <HStack align="baseline" gap="3" className="shrink-0">
            <SectionHeader.Aside>{chain.length} routines</SectionHeader.Aside>
            {!loop && chain[0] !== undefined && (
              <Text asChild variant="body-sm" tone="secondary" hasHoverUnderline>
                <Link to={getFlowPath(chain[0].name)}>Open flow</Link>
              </Text>
            )}
          </HStack>
        }
      >
        Flow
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
        <Collapsible.Root open={isLastRunsOpen} onOpenChange={setIsLastRunsOpen} asChild>
          <Box borderSide="top" border="faint">
            {/* The padding under the toggle folds away with the runs, which bring their own. */}
            <HStack
              variant="body-sm"
              tone="muted"
              align="center"
              gap="2"
              className={cn(
                'min-w-0 px-4 pt-3 transition-[padding] duration-md ease-out-quint',
                !isLastRunsOpen && 'pb-3',
              )}
            >
              <Text id={lastRunsId} as="h3" className="shrink-0">
                <Collapsible.Trigger asChild>
                  <HStack
                    type="button"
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
                </Collapsible.Trigger>
              </Text>
              <Text
                aria-hidden={isLastRunsOpen || undefined}
                className={cn('ml-auto truncate pl-2', isLastRunsOpen && 'invisible')}
              >
                {formatChainRunsSummary(chain)}
              </Text>
            </HStack>
            <Collapsible.Content>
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
            </Collapsible.Content>
            {loop && (
              <Text as="p" variant="body-sm" tone="negative" className="px-4 pb-3">
                {namesFormatter.format(loop)} start after each other in a loop. None of them starts
                this way until you remove startsAfter from one of them.
              </Text>
            )}
          </Box>
        </Collapsible.Root>
      </Card.Root>
    </Box>
  );
}
