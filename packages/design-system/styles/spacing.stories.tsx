import type { Meta, StoryObj } from '@storybook/react-vite';

interface Step {
  name: string;
  px: number;
  className: string;
}

const STEPS: Step[] = [
  { name: '0', px: 0, className: 'w-0' },
  { name: 'px', px: 1, className: 'w-px' },
  { name: '0.5', px: 2, className: 'w-0.5' },
  { name: '1', px: 4, className: 'w-1' },
  { name: '1.5', px: 6, className: 'w-1.5' },
  { name: '2', px: 8, className: 'w-2' },
  { name: '2.5', px: 10, className: 'w-2.5' },
  { name: '3', px: 12, className: 'w-3' },
  { name: '3.5', px: 14, className: 'w-3.5' },
  { name: '4', px: 16, className: 'w-4' },
  { name: '5', px: 20, className: 'w-5' },
  { name: '6', px: 24, className: 'w-6' },
  { name: '8', px: 32, className: 'w-8' },
  { name: '10', px: 40, className: 'w-10' },
  { name: '12', px: 48, className: 'w-12' },
  { name: '16', px: 64, className: 'w-16' },
  { name: '20', px: 80, className: 'w-20' },
];

function SpacingScale() {
  return (
    <div className="space-y-4">
      <p className="max-w-xl text-body text-fg-secondary">
        Padding, gap and space take one of these steps. Lint fails on any other.
      </p>
      <dl className="grid grid-cols-[4rem_4rem_1fr] items-center gap-x-6 gap-y-2">
        {STEPS.map(step => (
          <div key={step.name} className="contents">
            <dt className="font-mono text-body-sm text-fg">{step.name}</dt>
            <dd className="font-mono text-body-sm text-fg-muted">{step.px}px</dd>
            <dd>
              <div className={`h-3 rounded-xs bg-info ${step.className}`} />
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const meta = {
  title: 'Foundations/Spacing',
  component: SpacingScale,
  tags: ['!autodocs'],
} satisfies Meta<typeof SpacingScale>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Scale: Story = {};
