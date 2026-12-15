import { Icon } from '../icon';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../button';
import * as Command from './command';
import { Kbd } from '../kbd';
import { FileText, Play } from 'lucide-react';
import { useState } from 'react';

const ROUTINES = ['weekly-report', 'dependency-updates', 'triage-issues'];
const RUNS = ['weekly-report #42', 'triage-issues #17'];

function CommandContent() {
  return (
    <>
      <Command.Input placeholder="Search routines and runs" />
      <Command.Empty>Nothing found</Command.Empty>
      <Command.List>
        <Command.Group heading="Routines">
          {ROUTINES.map(routine => (
            <Command.Item key={routine}>
              <Icon icon={FileText} size="md" />
              {routine}
            </Command.Item>
          ))}
        </Command.Group>
        <Command.Group heading="Runs">
          {RUNS.map(run => (
            <Command.Item key={run}>
              <Icon icon={Play} size="md" />
              {run}
            </Command.Item>
          ))}
        </Command.Group>
      </Command.List>
    </>
  );
}

const meta = {
  title: 'Components/Command',
  component: Command.Root,
  subcomponents: {
    'Command.Dialog': Command.Dialog,
    'Command.Header': Command.Header,
    'Command.Input': Command.Input,
    'Command.List': Command.List,
    'Command.Empty': Command.Empty,
    'Command.Loading': Command.Loading,
    'Command.Group': Command.Group,
    'Command.Item': Command.Item,
  },
  args: { label: 'Search' },
} satisfies Meta<typeof Command.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Inline: Story = {
  render: args => (
    <Command.Root
      {...args}
      className="max-w-xl overflow-hidden rounded-xl border border-line bg-surface"
    >
      <CommandContent />
    </Command.Root>
  ),
};

export const Loading: Story = {
  render: args => (
    <Command.Root
      {...args}
      shouldFilter={false}
      className="max-w-xl overflow-hidden rounded-xl border border-line bg-surface"
    >
      <Command.Input placeholder="Search routines and runs" value="report" />
      <Command.Loading>Searching the runs…</Command.Loading>
      <Command.List />
    </Command.Root>
  ),
};

function CommandDialogDemo() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setIsOpen(true)}>
        Search <Kbd>⌘K</Kbd>
      </Button>
      <Command.Dialog title="Search" open={isOpen} onOpenChange={setIsOpen}>
        <Command.Root label="Search">
          <CommandContent />
        </Command.Root>
      </Command.Dialog>
    </>
  );
}

export const Dialog: Story = {
  render: () => <CommandDialogDemo />,
};

export const NoResults: Story = {
  render: args => (
    <Command.Root
      {...args}
      shouldFilter={false}
      className="max-w-xl overflow-hidden rounded-xl border border-line bg-surface"
    >
      <Command.Input placeholder="Search routines and runs" value="zebra" />
      <Command.Empty>No results for “zebra”</Command.Empty>
      <Command.List />
    </Command.Root>
  ),
};

export const Small: Story = {
  render: args => (
    <Command.Root
      {...args}
      size="small"
      className="max-w-xs overflow-hidden rounded-lg border border-line bg-raised"
    >
      <CommandContent />
    </Command.Root>
  ),
};
