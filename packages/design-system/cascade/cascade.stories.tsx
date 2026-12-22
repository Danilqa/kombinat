import { Fragment } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Ban, Check, Clock, Hourglass, Loader, RotateCcw } from 'lucide-react';
import { Box } from '../primitives';
import { cn } from '../utils';
import * as Cascade from './cascade';
import type { CascadeVariant } from './cascade';

const ROWS = [0, 10, 5, 0, 5, 5, 10, 5, 5, 15, 20, 10, 10, 20];

interface SampleBlock {
  lines: readonly [number, number];
  sizerEnd: number | null;
  depth: number;
  tone: Cascade.CascadeTone;
  title: Parameters<typeof Cascade.Title>[0];
  isPulsing?: boolean;
}

const BLOCKS: SampleBlock[] = [
  {
    lines: [1, 13],
    sizerEnd: 2,
    depth: 0,
    tone: 'positive',
    title: {
      name: 'nightly-backup',
      time: '08:00',
      prefix: ':00',
      duration: '1 h 30 min',
      icon: { component: Check, tone: 'positive' },
    },
  },
  {
    lines: [2, 6],
    sizerEnd: 3,
    depth: 1,
    tone: 'info',
    title: {
      name: 'inbox-triage',
      time: '08:00',
      prefix: ':00',
      duration: '20 min',
      note: 'Retrying',
      icon: { component: RotateCcw, tone: 'info' },
    },
  },
  {
    lines: [3, 9],
    sizerEnd: 4,
    depth: 2,
    tone: 'negative',
    title: {
      name: 'dependency-update-and-release-notes-digest',
      time: '08:10',
      prefix: ':10',
      duration: '30 min',
      note: 'Timed out',
      icon: { component: Clock, tone: 'negative' },
      isMarked: true,
    },
  },
  {
    lines: [4, 8],
    sizerEnd: 5,
    depth: 3,
    tone: 'warning',
    isPulsing: true,
    title: {
      name: 'lint-sweep',
      time: '08:15',
      prefix: ':15',
      note: 'Running, 10 min so far',
      icon: { component: Loader, tone: 'warning', isSpinning: true },
    },
  },
  {
    lines: [5, 7],
    sizerEnd: null,
    depth: 4,
    tone: 'info',
    title: {
      name: 'issue-sorter',
      time: '08:15',
      prefix: ':15',
      duration: '10 min',
      note: 'Waiting for limit',
      icon: { component: Hourglass, tone: 'info' },
    },
  },
  {
    lines: [10, 11],
    sizerEnd: null,
    depth: 1,
    tone: 'neutral',
    title: {
      name: 'cost-report',
      time: '08:45',
      prefix: ':45',
      duration: '15 min',
      note: 'Aborted',
      icon: { component: Ban, tone: 'muted' },
    },
  },
  {
    lines: [11, 12],
    sizerEnd: null,
    depth: 1,
    tone: 'outlined',
    title: { name: 'weekly-planning', time: '09:00', prefix: ':00', duration: '20 min' },
  },
  {
    lines: [14, 15],
    sizerEnd: null,
    depth: 0,
    tone: 'dashed',
    title: {
      name: 'news-scan',
      time: '09:40',
      prefix: ':40',
      duration: '20 min',
      note: 'No past runs',
    },
  },
];

interface SampleProps {
  variant: CascadeVariant;
  className: string;
}

function Sample({ variant, className }: SampleProps) {
  return (
    <Box surface="surface" className={cn('py-2 pr-2', className)}>
      <Cascade.Root variant={variant} days={1} rows={ROWS}>
        <Cascade.Day column={0} />
        <Cascade.Hour line={1} label="08:00" />
        <Cascade.Hour line={11} label="09:00" />
        {BLOCKS.map(block => (
          <Fragment key={block.title.name}>
            <Cascade.Block
              asChild
              lines={block.lines}
              column={0}
              depth={block.depth}
              tone={block.tone}
              isPulsing={block.isPulsing ?? false}
            >
              <Box as="a" href="#">
                <Cascade.Title {...block.title} />
              </Box>
            </Cascade.Block>
            {block.sizerEnd !== null && (
              <Cascade.Sizer
                lines={[block.lines[0], block.sizerEnd]}
                column={0}
                depth={block.depth}
                tone={block.tone}
              >
                <Cascade.Title {...block.title} />
              </Cascade.Sizer>
            )}
          </Fragment>
        ))}
        <Cascade.Now line={12} column={0} />
      </Cascade.Root>
    </Box>
  );
}

const meta = {
  title: 'Components/Cascade',
  component: Cascade.Root,
  subcomponents: {
    'Cascade.Day': Cascade.Day,
    'Cascade.Hour': Cascade.Hour,
    'Cascade.Block': Cascade.Block,
    'Cascade.Sizer': Cascade.Sizer,
    'Cascade.Title': Cascade.Title,
    'Cascade.Now': Cascade.Now,
  },
  args: { variant: 'wide', days: 1, rows: ROWS },
} satisfies Meta<typeof Cascade.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Wide: Story = {
  render: () => <Sample variant="wide" className="max-w-3xl" />,
};

export const Compact: Story = {
  render: () => <Sample variant="compact" className="w-56" />,
};

export const Touch: Story = {
  render: () => <Sample variant="touch" className="max-w-sm" />,
};
