import type { Meta, StoryObj } from '@storybook/react-vite';

interface Duration {
  name: string;
  ms: number;
  use: string;
  className: string;
}

const DURATIONS: Duration[] = [
  { name: 'duration-xs', ms: 100, use: 'Closing popovers and menus', className: 'duration-xs' },
  {
    name: 'duration-sm',
    ms: 150,
    use: 'Hover colours of buttons and rows',
    className: 'duration-sm',
  },
  { name: 'duration-md', ms: 200, use: 'Icons that move on hover, tabs', className: 'duration-md' },
  { name: 'duration-lg', ms: 300, use: 'Content that fades in', className: 'duration-lg' },
  { name: 'duration-xl', ms: 500, use: 'The star of the star bar', className: 'duration-xl' },
];

function MotionScale() {
  return (
    <div className="space-y-4">
      <p className="max-w-xl text-body text-fg-secondary">
        Hover a row to play its duration with ease-out-quint. delay-* and animation-duration-* take
        the same steps.
      </p>
      <dl className="grid max-w-3xl grid-cols-[8rem_4rem_1fr_12rem] items-center gap-x-6 gap-y-3">
        {DURATIONS.map(duration => (
          <div key={duration.name} className="group contents">
            <dt className="font-mono text-body-sm text-fg">{duration.name}</dt>
            <dd className="font-mono text-body-sm text-fg-muted">{duration.ms}ms</dd>
            <dd className="text-body text-fg-secondary">{duration.use}</dd>
            <dd className="h-3 rounded-full bg-raised">
              <div
                className={`size-3 rounded-full bg-info transition-transform ease-out-quint group-hover:translate-x-44 ${duration.className}`}
              />
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const meta = {
  title: 'Foundations/Motion',
  component: MotionScale,
  tags: ['!autodocs'],
} satisfies Meta<typeof MotionScale>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Scale: Story = {};
