import type { Meta, StoryObj } from '@storybook/react-vite';
import { Box } from '../box';
import { Text } from '../text';
import { Grid } from './grid';

const GAPS = ['0', '0.5', '1', '1.5', '2', '2.5', '3', '4', '5', '6', '8', '10', '12'] as const;

const ROUTINES = [
  'weekly-report',
  'dependency-updates',
  'triage-issues',
  'release-notes',
  'flaky-e2e-fixer',
  'support-signals',
];

interface CellProps {
  label: string;
}

function Cell({ label }: CellProps) {
  return (
    <Box surface="raised" border="default" borderSide="all" radius="md" className="px-3 py-2">
      <Text variant="body-sm">{label}</Text>
    </Box>
  );
}

const meta = {
  title: 'Primitives/Grid',
  component: Grid,
  args: { gap: '3', className: 'grid-cols-3' },
  argTypes: {
    gap: { control: 'select', options: GAPS },
    gapX: { control: 'select', options: GAPS },
    gapY: { control: 'select', options: GAPS },
    align: { control: 'inline-radio', options: ['start', 'center', 'end', 'baseline', 'stretch'] },
  },
  render: args => (
    <Grid {...args}>
      {ROUTINES.map(routine => (
        <Cell key={routine} label={routine} />
      ))}
    </Grid>
  ),
} satisfies Meta<typeof Grid>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Responsive: Story = {
  args: { gap: '3', className: 'sm:grid-cols-2 lg:grid-cols-3' },
};

export const TermsAndValues: Story = {
  render: () => (
    <Grid as="dl" gapX="4" gapY="1" className="grid-cols-fit-fill">
      <Text as="dt" tone="muted">
        Schedule
      </Text>
      <Text as="dd">Daily at 02:00</Text>
      <Text as="dt" tone="muted">
        Agent
      </Text>
      <Text as="dd" font="mono">
        claude
      </Text>
      <Text as="dt" tone="muted">
        Next run
      </Text>
      <Text as="dd">in 12 hr.</Text>
    </Grid>
  ),
};
