import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  Brain,
  CalendarClock,
  CalendarDays,
  ChartColumn,
  ChevronLeft,
  ChevronRight,
  CloudOff,
  EyeOff,
  Gauge,
  GitMerge,
  History,
  Hourglass,
  Inbox,
  Layers,
  Link as LinkIcon,
  MessageSquare,
  MoonStar,
  Play,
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
  type LucideIcon,
} from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { Button, Carousel, Conveyor, type ConveyorItem, Icon, cn } from 'design-system';
import { Text, Grid, HStack, VStack, Box } from 'design-system/primitives';
import { routineNameSchema } from 'domains/routine/ids';
import { CALENDAR_PATH, ROUTINES_PATH, RUNS_PATH, getRoutinePath } from 'web-app/paths';
import { NPM_URL, REPO_URL } from '../../constants';
import { demoRoutines } from '../../demo-api/sample';
import { CodePanel } from './code-panel';
import cyclops from './drawings/head-cyclops.svg';
import gears from './drawings/head-gears.svg';
import hardhat from './drawings/head-hardhat.svg';
import miner from './drawings/head-miner.svg';
import muffs from './drawings/head-muffs.svg';
import respirator from './drawings/head-respirator.svg';
import { WelcomeCard } from './welcome-card';
import {
  AlertedWorker,
  AlertedWorkerOnPhone,
  HidingWorkers,
  HidingWorkersOnPhone,
  UndercoverWorkers,
  UndercoverWorkersOnPhone,
  WorkersWithTools,
  WorkersWithToolsOnPhone,
} from './worker-scenes';
import { WorkerHead } from './workers';

interface Slide {
  label: string;
  content: ReactNode;
}

interface ExploreLink {
  to: string;
  icon: LucideIcon;
  title: string;
  caption: string;
}

const EXPLORE_LINKS: ExploreLink[] = [
  {
    to: getRoutinePath(routineNameSchema.parse('night-agent-tasks')),
    icon: MoonStar,
    title: 'Night agents',
    caption: 'Draft PRs while you sleep',
  },
  {
    to: getRoutinePath(routineNameSchema.parse('write-release-notes')),
    icon: Play,
    title: 'A transcript',
    caption: 'Every tool call of a run',
  },
  { to: CALENDAR_PATH, icon: CalendarDays, title: 'The week', caption: 'Past and planned runs' },
  { to: RUNS_PATH, icon: History, title: 'Every run', caption: 'Status, turns and cost' },
];

interface Reason {
  worker: string;
  title: string;
  text: string;
}

const REASONS: Reason[] = [
  {
    worker: hardhat,
    title: 'Merging is the deploy',
    text: 'A routine goes through review like code and is live within 5 minutes.',
  },
  {
    worker: muffs,
    title: 'Your setup, as is',
    text: 'Agents run with your logins, skills, MCP servers and CLAUDE.md.',
  },
  {
    worker: cyclops,
    title: 'No API bill',
    text: 'Claude Code and Codex use the subscription you already pay for.',
  },
  {
    worker: gears,
    title: 'Every run on record',
    text: 'Full transcripts in the browser, in the terminal and on your phone.',
  },
  {
    worker: miner,
    title: 'It stops when it should',
    text: 'Timeouts, an optional budget cap and no overlapping runs.',
  },
  {
    worker: respirator,
    title: 'Small',
    text: 'One command, two dependencies, no cloud and no database.',
  },
];

const FEATURES: ConveyorItem[] = [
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

const INSTALL_SLIDE_INDEX = 3;

interface ExternalLinkProps extends ComponentProps<'a'> {
  href: string;
}

// Button asChild passes its classes down, so the rest of the props go to the anchor.
function ExternalLink({ href, children, ...props }: ExternalLinkProps) {
  return (
    <a href={href} target="_blank" rel="noreferrer" {...props}>
      {children}
      <Icon
        icon={ArrowUpRight}
        className="transition-transform duration-md ease-out-quint group-hover/button:translate-x-0.5 group-hover/button:-translate-y-0.5"
      />
    </a>
  );
}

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

function WebhookRoutineFile() {
  return (
    <CodePanel title="routines/on-call-engineer.md">
      <Text className="text-fg-faint">---</Text>
      {'\n'}
      <Text className="text-fg-muted">cwd:</Text> ~/code/app{'\n'}
      <Text className="text-fg-muted">schedule:</Text> '0 9,13,17,21 * * *'{'\n'}
      <Text className="text-fg-muted">webhook:</Text> true{'\n'}
      <Text className="text-fg-muted">webhookGate:</Text> node scripts/verify-alert.ts{'\n'}
      <Text className="text-fg-faint">---</Text>
      {'\n\n'}
      When a 3rd-party alert starts this run{'\n'}
      through the webhook, it follows this prompt.
    </CodePanel>
  );
}

function InstallCommands() {
  return (
    <CodePanel title="Terminal">
      <Text className="text-fg-faint">$ </Text>pnpm add kombinat{'\n'}
      <Text className="text-fg-faint">$ </Text>mkdir routines{'\n'}
      <Text className="text-fg-faint">$ </Text>vim routines/night-agent-tasks.md{'\n'}
      <Text className="text-fg-faint">$ </Text>pnpm kombinat serve{'\n'}
      <Text className="text-positive">ui at http://localhost:7433</Text>
    </CodePanel>
  );
}

function ReasonList() {
  return (
    <Grid as="ul" align="start" gapX="8" gapY="4" className="sm:grid-cols-2 lg:grid-cols-3">
      {REASONS.map(({ worker, title, text }) => (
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

function ExploreLinks() {
  return (
    <Grid as="ul" gap="2" className="grid-cols-2">
      {EXPLORE_LINKS.map(({ to, icon, title, caption }) => (
        <Box as="li" key={to}>
          <Link
            to={to}
            className="group flex h-full flex-col gap-2 rounded-xl border border-line bg-glass-light p-3 transition-[translate,border-color,background-color] duration-md ease-out-quint hover:-translate-y-0.5 hover:border-line-strong hover:bg-raised active:translate-y-0"
          >
            <Icon
              icon={icon}
              size="md"
              tone="muted"
              hoverTone="fg"
              className="transition-[color,scale] duration-md ease-out-quint group-hover:scale-110"
            />
            <VStack as="span">
              <Text className="text-body font-medium text-fg">{title}</Text>
              <Text className="text-body-sm text-fg-muted">{caption}</Text>
            </VStack>
          </Link>
        </Box>
      ))}
    </Grid>
  );
}

function HowToInstallButton() {
  const { scrollTo } = Carousel.useCarousel();
  return (
    <Button variant="secondary" size="small" isGlass onClick={() => scrollTo(INSTALL_SLIDE_INDEX)}>
      How to install
      <Icon
        icon={ArrowRight}
        className="transition-transform duration-md ease-out-quint group-hover/button:translate-x-0.5"
      />
    </Button>
  );
}

interface CarouselControlsProps {
  slides: Slide[];
}

function CarouselControls({ slides }: CarouselControlsProps) {
  const { selectedIndex, scrollTo, scrollPrev, scrollNext } = Carousel.useCarousel();
  return (
    <HStack align="center" justify="between" className="mt-3 px-4 sm:px-6">
      <HStack align="center">
        {slides.map((slide, index) => (
          <button
            key={slide.label}
            type="button"
            aria-label={`Show ${slide.label}`}
            aria-current={index === selectedIndex || undefined}
            onClick={() => scrollTo(index)}
            className="group flex h-6 cursor-pointer items-center px-1"
          >
            <Text
              className={cn(
                'block h-1.5 rounded-full transition-[width,background-color] duration-lg ease-out-quint',
                index === selectedIndex ? 'w-5 bg-fg' : 'w-1.5 bg-fg-faint group-hover:bg-fg-muted',
              )}
            />
          </button>
        ))}
      </HStack>
      <HStack align="center" gap="1">
        <Button
          variant="tertiary"
          size="icon-small"
          aria-label="Previous card"
          onClick={scrollPrev}
        >
          <Icon
            icon={ChevronLeft}
            className="transition-transform duration-md ease-out-quint group-hover/button:-translate-x-0.5"
          />
        </Button>
        <Text className="min-w-9 text-center text-body-sm text-fg-muted tabular-nums">
          {selectedIndex + 1} / {slides.length}
        </Text>
        <Button variant="tertiary" size="icon-small" aria-label="Next card" onClick={scrollNext}>
          <Icon
            icon={ChevronRight}
            className="transition-transform duration-md ease-out-quint group-hover/button:translate-x-0.5"
          />
        </Button>
      </HStack>
    </HStack>
  );
}

export function WelcomeBanner() {
  const { pathname } = useLocation();

  const slides: Slide[] = [
    {
      label: 'Welcome',
      content: (
        <WelcomeCard
          backdrop="ribbon"
          title="Run agents on a schedule"
          aside={
            <HidingWorkers>
              <RoutineFile />
            </HidingWorkers>
          }
          scene={<HidingWorkersOnPhone />}
          actions={
            <>
              <Button asChild size="small">
                <ExternalLink href={REPO_URL}>View on GitHub</ExternalLink>
              </Button>
              <HowToInstallButton />
            </>
          }
        >
          <Text as="p">
            One routine – one markdown file. Just merge it and it is live. Any Mac or Linux machine
            then runs it with <Text as="strong">Claude Code</Text>, <Text as="strong">Codex</Text>{' '}
            or any shell command, on the subscription you already pay for.
          </Text>
        </WelcomeCard>
      ),
    },
    {
      label: 'Why another tool?',
      content: (
        <WelcomeCard backdrop="ripples" title="Why another tool?" details={<ReasonList />}>
          <Text as="p">
            A cron job, a CI workflow or a hosted agent platform can run a prompt too. Here is what
            Kombinat does differently.
          </Text>
        </WelcomeCard>
      ),
    },
    {
      label: 'Webhooks',
      content: (
        <WelcomeCard
          backdrop="thermal"
          title="Runs when something happens"
          aside={
            <AlertedWorker>
              <WebhookRoutineFile />
            </AlertedWorker>
          }
          scene={<AlertedWorkerOnPhone />}
          actions={
            <>
              <Button asChild size="small">
                <ExternalLink href={`${REPO_URL}/blob/main/docs/webhook.md`}>
                  How webhooks work
                </ExternalLink>
              </Button>
              <Button asChild variant="secondary" size="small" isGlass>
                <Link to={getRoutinePath(routineNameSchema.parse('on-call-engineer'))}>
                  See its runs
                  <Icon
                    icon={ArrowRight}
                    className="transition-transform duration-md ease-out-quint group-hover/button:translate-x-0.5"
                  />
                </Link>
              </Button>
            </>
          }
        >
          <Text as="p">
            Add <Text as="strong">webhook: true</Text> and any app that can send a POST request
            starts the routine: an alert, a deploy or a form. The request body is added to the
            prompt, so the agent knows what happened. Here a 3rd-party service calls{' '}
            <Text as="strong">on-call-engineer</Text> on every alert.
          </Text>
        </WelcomeCard>
      ),
    },
    {
      label: 'Install',
      content: (
        <WelcomeCard
          backdrop="swirl"
          title="Running in a minute"
          aside={
            <WorkersWithTools>
              <InstallCommands />
            </WorkersWithTools>
          }
          scene={<WorkersWithToolsOnPhone />}
          actions={
            <>
              <Button asChild size="small">
                <ExternalLink href={`${REPO_URL}#readme`}>Read the quickstart</ExternalLink>
              </Button>
              <Button asChild variant="secondary" size="small" isGlass>
                <ExternalLink href={NPM_URL}>npm package</ExternalLink>
              </Button>
            </>
          }
        >
          <Text as="p">
            Add the package to the repository that holds your routines, put a routine in{' '}
            <Text as="strong">routines/</Text> and start it. The dashboard opens at{' '}
            <Text as="strong">localhost:7433</Text>, and{' '}
            <Text as="strong">pnpm kombinat install</Text> keeps it running in the background and
            after reboots, on macOS and Linux.
          </Text>
        </WelcomeCard>
      ),
    },
    {
      label: 'Playground',
      content: (
        <WelcomeCard
          backdrop="corners"
          title="Make yourself at home"
          aside={
            <UndercoverWorkers>
              <ExploreLinks />
            </UndercoverWorkers>
          }
          scene={<UndercoverWorkersOnPhone />}
        >
          <Text as="p">
            Click around, open any run and press <Text as="strong">Run now</Text>: it finishes in 30
            seconds. Everything here is made up. The {demoRoutines.length} routines of an imaginary
            team and their runs, transcripts and calendar are generated in your browser, so nothing
            leaves this page.
          </Text>
        </WelcomeCard>
      ),
    },
  ];

  if (pathname !== ROUTINES_PATH) return null;

  return (
    <Box className="mx-auto mb-6 max-w-page">
      <Carousel.Root aria-label="About this demo">
        <Carousel.Content>
          {slides.map((slide, index) => (
            <Carousel.Item
              key={slide.label}
              index={index}
              aria-label={`${index + 1} of ${slides.length}: ${slide.label}`}
              hasPageGutter
              className="group/slide"
            >
              {slide.content}
            </Carousel.Item>
          ))}
        </Carousel.Content>
        <CarouselControls slides={slides} />
      </Carousel.Root>
      <Conveyor label="Features" items={FEATURES} className="mx-4 mt-4 sm:mx-6" />
    </Box>
  );
}
