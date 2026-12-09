import type { Meta, StoryObj } from '@storybook/react-vite';
import { Check, ChevronDown, Loader, Play, RotateCcw } from 'lucide-react';
import { Icon } from './icon';

const meta = {
  title: 'Components/Icon',
  component: Icon,
  args: { icon: Play, size: 'md', tone: 'current', weight: 'regular' },
  argTypes: {
    icon: { control: false },
    size: { control: 'inline-radio', options: ['2xs', 'xs', 'sm', 'md'] },
    tone: {
      control: 'select',
      options: [
        'current',
        'fg',
        'secondary',
        'muted',
        'faint',
        'positive',
        'negative',
        'warning',
        'info',
      ],
    },
    weight: { control: 'inline-radio', options: ['regular', 'bold'] },
    spin: { control: 'inline-radio', options: ['none', 'regular', 'slow'] },
  },
} satisfies Meta<typeof Icon>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-4 text-fg">
      <Icon icon={Check} size="2xs" />
      <Icon icon={Check} size="xs" />
      <Icon icon={Check} size="sm" />
      <Icon icon={Check} size="md" />
    </div>
  ),
};

export const Tones: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <Icon icon={RotateCcw} size="md" tone="fg" />
      <Icon icon={RotateCcw} size="md" tone="secondary" />
      <Icon icon={RotateCcw} size="md" tone="muted" />
      <Icon icon={RotateCcw} size="md" tone="faint" />
      <Icon icon={RotateCcw} size="md" tone="positive" />
      <Icon icon={RotateCcw} size="md" tone="negative" />
      <Icon icon={RotateCcw} size="md" tone="warning" />
      <Icon icon={RotateCcw} size="md" tone="info" />
    </div>
  ),
};

export const Spinning: Story = {
  render: () => (
    <div className="flex items-center gap-4 text-fg-muted">
      <Icon icon={Loader} size="sm" spin="regular" />
      <Icon icon={Loader} size="sm" spin="slow" />
    </div>
  ),
};

export const LineAligned: Story = {
  render: () => (
    <p className="flex max-w-xs items-start gap-2 text-body text-fg">
      <Icon icon={ChevronDown} size="md" tone="info" isLineAligned className="shrink-0" />
      The icon centres on the first line of a text that wraps onto a second line.
    </p>
  ),
};
