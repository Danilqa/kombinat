import { ChevronDown } from 'lucide-react';
import { Card, DayBar, HStack, Icon, SectionHeader, Stat, Text, cn } from 'design-system';
import type { TokenCounts, TokenDay, TokenUsage } from 'domains/run/types';
import { formatTokens, formatTokenShare, getTokenTotal, parseLocalDate } from 'domains/run/utils';
import { formatDayMonth, formatWeekday } from 'utils/date-time';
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
    <section>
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
          <div className="flex flex-col gap-6 p-4 md:flex-row md:items-end md:gap-10">
            <dl className="grid shrink-0 grid-cols-3 gap-6 md:w-96">
              <Stat label="Used" value={formatTokens(total)} note={runsLabel} />
              <Stat
                label="Per run"
                value={formatTokens(Math.round(total / usage.runs))}
                note="on average"
              />
              <Stat label="Share" value={formatTokenShare(usage.share)} note="of all routines" />
            </dl>
            <ol aria-label="Tokens per day" className="flex min-w-0 flex-1 gap-1.5 sm:gap-2">
              {usage.days.map((day, index) => (
                <TokenDayBar
                  key={day.date}
                  day={day}
                  maxTotal={maxDayTotal}
                  isToday={index === usage.days.length - 1}
                />
              ))}
            </ol>
          </div>
          <HStack
            as="dl"
            borderSide="top"
            border="faint"
            variant="body-sm"
            isWrapping
            className="gap-x-6 gap-y-1 px-4 py-3"
          >
            {TOKEN_KINDS.map(([kind, label]) => (
              <div key={kind} className="flex gap-1.5">
                <Text as="dt" tone="muted">
                  {label}
                </Text>
                <Text as="dd" tone="fg" isNumeric>
                  {formatTokens(usage.counts[kind])}
                </Text>
              </div>
            ))}
          </HStack>
        </Card.Root>
      )}
    </section>
  );
}
