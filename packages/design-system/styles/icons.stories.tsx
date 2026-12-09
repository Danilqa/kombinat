import type { Meta, StoryObj } from '@storybook/react-vite';
import { Check } from 'lucide-react';
import { Icon } from '../icon';

interface IconStep {
  size: '2xs' | 'xs' | 'sm' | 'md';
  px: number;
  use: string;
}

const SIZES: IconStep[] = [
  { size: '2xs', px: 10, use: 'Calendar blocks and the legend, with a thicker line' },
  { size: 'xs', px: 12, use: 'Badges and links that leave the app' },
  { size: 'sm', px: 14, use: 'Buttons, tabs, menu items and the nav' },
  { size: 'md', px: 16, use: 'Callouts, command items and disclosure chevrons' },
];

function IconScale() {
  return (
    <dl className="grid max-w-3xl grid-cols-[8rem_3rem_1fr] items-center gap-x-6 gap-y-3">
      {SIZES.map(step => (
        <div key={step.size} className="contents">
          <dt className="flex items-center gap-3 font-mono text-body-sm text-fg">
            <Icon icon={Check} size={step.size} />
            {step.size}
          </dt>
          <dd className="font-mono text-body-sm text-fg-muted">{step.px}px</dd>
          <dd className="text-body text-fg-secondary">{step.use}</dd>
        </div>
      ))}
    </dl>
  );
}

const meta = {
  title: 'Foundations/Icons',
  component: IconScale,
  tags: ['!autodocs'],
} satisfies Meta<typeof IconScale>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Scale: Story = {};
