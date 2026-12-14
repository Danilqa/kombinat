import {
  Bot,
  Brain,
  CalendarClock,
  ChartColumn,
  CloudOff,
  EyeOff,
  Gauge,
  GitMerge,
  Hourglass,
  Inbox,
  Layers,
  Link as LinkIcon,
  MessageSquare,
  MoonStar,
  Plug,
  RotateCcw,
  Shapes,
  ScrollText,
  SkipForward,
  Smartphone,
  SquareTerminal,
  Terminal,
  Timer,
  Users,
  Wallet,
  Webhook,
  Zap,
} from 'lucide-react';
import type { ReactNode } from 'react';
import type { ConveyorItem } from 'design-system';
import { Text, Grid, HStack, VStack } from 'design-system/primitives';
import { CodePanel } from './code-panel';
import gears from './drawings/head-gears.svg';
import hardhat from './drawings/head-hardhat.svg';
import miner from './drawings/head-miner.svg';
import muffs from './drawings/head-muffs.svg';
import respirator from './drawings/head-respirator.svg';
import { WelcomeCard } from './welcome-card';
import { WorkerHead } from './workers';

export interface WelcomeSlide {
  label: string;
  content: ReactNode;
}

interface Reason {
  worker: string;
  title: string;
  text: string;
}

export const FEATURES: ConveyorItem[] = [
  { icon: GitMerge, label: 'Routines in git' },
  { icon: Zap, label: 'Low-effort automations' },
  { icon: Shapes, label: 'Not opinionated' },
  { icon: CalendarClock, label: 'Cron schedules' },
  { icon: Webhook, label: 'Webhooks' },
  { icon: Bot, label: 'Claude Code and Codex' },
  { icon: SquareTerminal, label: 'Any CLI' },
  { icon: Plug, label: 'Your MCP servers' },
  { icon: Wallet, label: 'No API bill' },
  { icon: Users, label: 'Several subscriptions' },
  { icon: ChartColumn, label: 'Token insights' },
  { icon: Hourglass, label: 'Waits out usage limits' },
  { icon: RotateCcw, label: 'Retries' },
  { icon: SkipForward, label: 'Skips idle runs' },
  { icon: Layers, label: 'Parallel runs' },
  { icon: LinkIcon, label: 'Chains' },
  { icon: Brain, label: 'Memory' },
  { icon: Inbox, label: 'Inbox' },
  { icon: ScrollText, label: 'Full transcripts' },
  { icon: MessageSquare, label: 'Chat with a run' },
  { icon: Terminal, label: 'Terminal dashboard' },
  { icon: Smartphone, label: 'On your phone' },
  { icon: Timer, label: 'Timeouts' },
  { icon: Gauge, label: 'Budgets' },
  { icon: MoonStar, label: 'Catch-up after sleep' },
  { icon: CloudOff, label: 'No cloud, no database' },
  { icon: EyeOff, label: 'No telemetry' },
];

function RoutineFile() {
  return (
    <CodePanel title="routines/night-agent-tasks.md">
      <Text className="text-fg-faint">---</Text>
      {'\n'}
      <Text className="text-fg-muted">cwd:</Text> ~/code/app{'\n'}
      <Text className="text-fg-muted">schedule:</Text> '0 2 * * *'{'\n'}
      <Text className="text-fg-muted">agent:</Text> claude{'\n'}
      <Text className="text-fg-muted">model:</Text> claude-opus-5-5{'\n'}
      <Text className="text-fg-faint">---</Text>
      {'\n\n'}
      Pick up the open issues labelled `agent`,{'\n'}
      implement each one and open a draft PR.
    </CodePanel>
  );
}

// What keeps a run going when a model, a limit or another routine is in its way.
const ORCHESTRATION: Reason[] = [
  {
    worker: gears,
    title: 'Fallback models',
    text: 'When a model is overloaded or out of reach, the run moves on to the next one you listed.',
  },
  {
    worker: hardhat,
    title: 'Resumes after the limit',
    text: 'Hit the 5-hour or weekly limit, and the run picks up where it stopped once the window resets.',
  },
  {
    worker: muffs,
    title: 'Workflows',
    text: 'One routine hands its result to the next and waits for your approval where you ask.',
  },
  {
    worker: miner,
    title: 'Spending caps',
    text: 'A dollar or token budget and a timeout on every run. Nothing runs away.',
  },
  {
    worker: respirator,
    title: 'Queues',
    text: 'Webhooks, polled items and busy-time schedules wait their turn. Clear them anytime.',
  },
];

interface ReasonListProps {
  reasons: Reason[];
}

function ReasonList({ reasons }: ReasonListProps) {
  return (
    <Grid as="ul" align="start" gapX="8" gapY="4" className="@lg:grid-cols-2 @4xl:grid-cols-3">
      {reasons.map(({ worker, title, text }) => (
        <HStack key={title} as="li" align="center" gap="3">
          <WorkerHead drawing={worker} />
          <VStack as="span" gap="0.5">
            <Text className="text-body font-medium text-fg">{title}</Text>
            <Text className="text-body-sm text-fg-muted max-sm:hidden">{text}</Text>
          </VStack>
        </HStack>
      ))}
    </Grid>
  );
}

// The first card: a routine is one markdown file, shown on a phone too.
export const SETUP_SLIDE: WelcomeSlide = {
  label: 'Setup',
  content: (
    <WelcomeCard backdrop="ribbon" title="No tears, no hassle" aside={<RoutineFile />}>
      <Text as="p">
        A routine is one markdown file: its settings on top, its task below. Merge it and it runs.
      </Text>
    </WelcomeCard>
  ),
};

// The second card: what Kombinat does around a run.
export const ORCHESTRATION_SLIDE: WelcomeSlide = {
  label: 'Orchestration',
  content: (
    <WelcomeCard
      backdrop="ripples"
      title="Orchestration"
      details={<ReasonList reasons={ORCHESTRATION} />}
    >
      <Text as="p">
        Kombinat handles limits, busy models and long chains of work. Your routine finishes instead
        of failing halfway.
      </Text>
    </WelcomeCard>
  ),
};
