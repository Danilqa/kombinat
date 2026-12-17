import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge, type BadgeVariant } from '../badge';
import * as Table from './table';
import { useState } from 'react';
import { Text, Box } from '../primitives';

interface Run {
  id: number;
  routine: string;
  status: string;
  variant: BadgeVariant;
  duration: string;
}

const STATUSES = [
  { status: 'Succeeded', variant: 'positive' },
  { status: 'Failed', variant: 'negative' },
  { status: 'Skipped', variant: 'warning' },
] as const;

const ROUTINES = ['weekly-report', 'dependency-updates', 'triage-issues', 'release-notes'];

function buildRuns(count: number): Run[] {
  return Array.from({ length: count }, (_, index) => {
    const { status, variant } = STATUSES[index % 3 === 2 ? index % 2 : 0] ?? STATUSES[0];
    return {
      id: count - index,
      routine: ROUTINES[index % ROUTINES.length] ?? 'weekly-report',
      status,
      variant,
      duration: `${(index % 5) + 1}m ${(index * 7) % 60}s`,
    };
  });
}

function RunCells({ run }: RunCellsProps) {
  return (
    <>
      <Table.Cell>
        <Text font="mono" variant="body-sm" tone="muted">
          #{run.id}
        </Text>
      </Table.Cell>
      <Table.Cell>{run.routine}</Table.Cell>
      <Table.Cell>
        <Badge variant={run.variant}>{run.status}</Badge>
      </Table.Cell>
      <Table.Cell align="end" tone="secondary">
        {run.duration}
      </Table.Cell>
    </>
  );
}

interface RunCellsProps {
  run: Run;
}

const meta = {
  title: 'Components/Table',
  component: Table.Root,
  subcomponents: {
    'Table.Header': Table.Header,
    'Table.Body': Table.Body,
    'Table.Footer': Table.Footer,
    'Table.Row': Table.Row,
    'Table.Head': Table.Head,
    'Table.Cell': Table.Cell,
    'Table.Caption': Table.Caption,
  },
} satisfies Meta<typeof Table.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: args => (
    <Box radius="xl" borderSide="all" border="default" surface="surface">
      <Table.Root {...args}>
        <Table.Header>
          <Table.Row>
            <Table.Head className="w-24" count={6}>
              Run
            </Table.Head>
            <Table.Head>Routine</Table.Head>
            <Table.Head>Status</Table.Head>
            <Table.Head align="end">Duration</Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {buildRuns(6).map(run => (
            <Table.Row key={run.id}>
              <RunCells run={run} />
            </Table.Row>
          ))}
        </Table.Body>
        <Table.Footer>
          <Table.Row>
            <Table.Cell colSpan={3}>6 runs</Table.Cell>
            <Table.Cell align="end">14m 30s</Table.Cell>
          </Table.Row>
        </Table.Footer>
        <Table.Caption>The last runs of every routine</Table.Caption>
      </Table.Root>
    </Box>
  ),
};

const PAGE_SIZE = 50;
const TOTAL_RUNS = 500;
const ALL_RUNS = buildRuns(TOTAL_RUNS);

function VirtualTableDemo() {
  const [count, setCount] = useState(PAGE_SIZE);
  return (
    <Box radius="xl" borderSide="all" border="default" surface="surface">
      <Table.VirtualRoot
        data={ALL_RUNS.slice(0, count)}
        totalCount={TOTAL_RUNS}
        header={
          <Table.Row>
            <Table.Head width="15%">Run</Table.Head>
            <Table.Head width="40%">Routine</Table.Head>
            <Table.Head width="25%" phoneWidth="20%">
              Status
            </Table.Head>
            <Table.Head align="end" width="20%" phoneWidth="25%">
              Duration
            </Table.Head>
          </Table.Row>
        }
        computeItemKey={run => run.id}
        renderCells={run => <RunCells run={run} />}
        getRowProps={() => ({})}
        onEndReached={() => setCount(current => Math.min(current + PAGE_SIZE, TOTAL_RUNS))}
      />
    </Box>
  );
}

export const Virtual: Story = {
  render: () => <VirtualTableDemo />,
};

export const CellVariants: Story = {
  render: () => (
    <Box radius="xl" borderSide="all" border="default" surface="surface">
      <Table.Root>
        <Table.Header>
          <Table.Row>
            <Table.Head>tone=&quot;default&quot;</Table.Head>
            <Table.Head>tone=&quot;secondary&quot;</Table.Head>
            <Table.Head>tone=&quot;negative&quot;</Table.Head>
            <Table.Head align="end">align=&quot;end&quot;</Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          <Table.Row>
            <Table.Cell>weekly-report</Table.Cell>
            <Table.Cell tone="secondary">Scheduled</Table.Cell>
            <Table.Cell tone="negative">2 failed</Table.Cell>
            <Table.Cell align="end">14m 30s</Table.Cell>
          </Table.Row>
          <Table.Row onClick={() => undefined}>
            <Table.Cell>A row with onClick</Table.Cell>
            <Table.Cell tone="secondary">gets the pointer</Table.Cell>
            <Table.Cell tone="negative">0 failed</Table.Cell>
            <Table.Cell align="end">2m 05s</Table.Cell>
          </Table.Row>
        </Table.Body>
      </Table.Root>
    </Box>
  ),
};
