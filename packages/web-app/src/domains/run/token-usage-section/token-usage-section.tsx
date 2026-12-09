import { ChevronDown } from 'lucide-react';
import { Card, DayBar, Icon, SectionHeader, Stat, cn } from 'design-system';
import { HStack, Text, Box, VStack, Grid } from 'design-system/primitives';
import { formatTokens, getTokenTotal } from 'domains/run/tokens';
import type { TokenCounts, TokenDay, TokenUsage } from 'domains/run/types';
import { formatDayMonth, formatWeekday, parseLocalDate } from 'utils/date-time';
import { formatShare } from 'utils/number-format';
import { useStoredBoolean } from '@web-app/hooks';

interface TokenDayBarProps {
  day: TokenDay;
  maxTotal: number;
  isToday: boolean;
}

function TokenDayBar({ day, maxTotal, isToday }: TokenDayBarProps) {
  const date = parseLocalDate(day.date);
  return (
    <DayBar
      label={`${formatWeekday(date)} ${formatDayMonth(date)}: ${formatTokens(day.total)} tokens`}
      segments={[{ value: day.total, tone: isToday ? 'strong' : 'faint' }]}
      maxTotal={maxTotal}
      caption={formatWeekday(date)}
    />
  );
}

const TOKEN_KINDS: [keyof TokenCounts, string][] = [
  ['input', 'Input'],
  ['output', 'Output'],
  ['cacheWrite', 'Cache write'],
  ['cacheRead', 'Cache read'],
];

const OPEN_KEY = 'kombinat:routine:token-usage-open';
const PANEL_ID = 'token-usage';

interface TokenUsageSectionProps {
  usage: TokenUsage;
}

export function TokenUsageSection({ usage }: TokenUsageSectionProps) {
  const [isOpen, setIsOpen] = useStoredBoolean(OPEN_KEY, false);
  const total = getTokenTotal(usage.counts);
  const maxDayTotal = Math.max(...usage.days.map(day => day.total));
  const runsLabel = `${usage.runs} ${usage.runs === 1 ? 'run' : 'runs'}`;
  return (
    <Box as="section">
      <SectionHeader.Root
        aside={
          <SectionHeader.Aside>
            {isOpen ? 'Includes cache reads' : `${formatTokens(total)} in ${runsLabel}`}
          </SectionHeader.Aside>
        }
      >
        <HStack
          type="button"
          aria-expanded={isOpen}
          aria-controls={PANEL_ID}
          onClick={() => setIsOpen(!isOpen)}
          as="button"
          radius="sm"
          hoverTone="fg"
          align="center"
          gap="1.5"
          className="group tap-area cursor-pointer transition-colors"
        >
          Tokens, last 7 days
          <Icon
            icon={ChevronDown}
            size="md"
            tone="muted"
            hoverTone="fg"
            className={cn(
              'transition-[rotate,color] duration-md ease-out-quint',
              isOpen && 'rotate-180',
            )}
          />
        </HStack>
      </SectionHeader.Root>
      {isOpen && (
        <Card.Root id={PANEL_ID} className="animate-in duration-md fade-in">
          <VStack gap="6" className="p-4 md:flex-row md:items-end md:gap-10">
            <Grid as="dl" gap="6" className="shrink-0 grid-cols-3 md:w-96">
              <Stat label="Used" value={formatTokens(total)} note={runsLabel} />
              <Stat
                label="Per run"
                value={formatTokens(Math.round(total / usage.runs))}
                note="on average"
              />
              <Stat label="Share" value={formatShare(usage.share)} note="of all routines" />
            </Grid>
            <HStack
              aria-label="Tokens per day"
              as="ol"
              gap="1.5"
              className="min-w-0 flex-1 sm:gap-2"
            >
              {usage.days.map((day, index) => (
                <TokenDayBar
                  key={day.date}
                  day={day}
                  maxTotal={maxDayTotal}
                  isToday={index === usage.days.length - 1}
                />
              ))}
            </HStack>
          </VStack>
          <HStack
            as="dl"
            borderSide="top"
            border="faint"
            variant="body-sm"
            isWrapping
            className="gap-x-6 gap-y-1 px-4 py-3"
          >
            {TOKEN_KINDS.map(([kind, label]) => (
              <HStack key={kind} gap="1.5">
                <Text as="dt" tone="muted">
                  {label}
                </Text>
                <Text as="dd" tone="fg" isNumeric>
                  {formatTokens(usage.counts[kind])}
                </Text>
              </HStack>
            ))}
          </HStack>
        </Card.Root>
      )}
    </Box>
  );
}
