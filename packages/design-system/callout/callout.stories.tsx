import type { Meta, StoryObj } from '@storybook/react-vite';
import { FolderGit2, Hourglass, ShieldAlert } from 'lucide-react';
import * as Callout from './callout';
import { VStack } from '../primitives';

const meta = {
  title: 'Components/Callout',
  component: Callout.Root,
  subcomponents: { 'Callout.Title': Callout.Title, 'Callout.Description': Callout.Description },
  args: { tone: 'info' },
  argTypes: { tone: { control: 'inline-radio', options: ['neutral', 'info', 'warning'] } },
} satisfies Meta<typeof Callout.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: args => (
    <Callout.Root {...args} aria-labelledby="callout-title" className="max-w-xl">
      <Callout.Title id="callout-title" icon={Hourglass} iconTone="info">
        Waiting for Claude&rsquo;s 5-hour limit to reset
      </Callout.Title>
      <Callout.Description>The run goes on by itself at 14:20.</Callout.Description>
    </Callout.Root>
  ),
};

export const Tones: Story = {
  render: () => (
    <VStack gap="3" className="max-w-xl">
      <Callout.Root aria-labelledby="neutral-title">
        <Callout.Title id="neutral-title" icon={FolderGit2} iconTone="info">
          Ran in its own worktree
        </Callout.Title>
        <Callout.Description>Your checkout stayed as it was.</Callout.Description>
      </Callout.Root>
      <Callout.Root tone="info" aria-labelledby="info-title">
        <Callout.Title id="info-title" icon={Hourglass} iconTone="info">
          Waiting for a free run slot
        </Callout.Title>
        <Callout.Description>Two runs of this routine are ahead of it.</Callout.Description>
      </Callout.Root>
      <Callout.Root tone="warning" aria-labelledby="warning-title">
        <Callout.Title id="warning-title" icon={ShieldAlert} iconTone="warning">
          1 action was blocked
        </Callout.Title>
        <Callout.Description>Nobody was there to approve it.</Callout.Description>
      </Callout.Root>
    </VStack>
  ),
};
