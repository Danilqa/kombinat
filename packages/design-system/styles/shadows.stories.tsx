import type { Meta, StoryObj } from '@storybook/react-vite';

interface Shadow {
  name: string;
  use: string;
  className: string;
}

const SHADOWS: Shadow[] = [
  { name: 'shadow-popover', use: 'Popovers, menus and dialogs', className: 'shadow-popover' },
  { name: 'shadow-focus', use: 'The focus ring of the base layer', className: 'shadow-focus' },
  { name: 'shadow-highlight', use: 'The top edge of a raised card', className: 'shadow-highlight' },
  {
    name: 'shadow-outline-negative',
    use: 'An invalid block',
    className: 'shadow-outline-negative',
  },
  {
    name: 'shadow-stripe-positive',
    use: 'A calendar block that succeeded',
    className: 'shadow-stripe-positive',
  },
  {
    name: 'shadow-stripe-negative',
    use: 'A calendar block that failed',
    className: 'shadow-stripe-negative',
  },
  {
    name: 'shadow-stripe-warning',
    use: 'A calendar block that waits',
    className: 'shadow-stripe-warning',
  },
  {
    name: 'shadow-stripe-info',
    use: 'A calendar block that runs',
    className: 'shadow-stripe-info',
  },
  {
    name: 'shadow-stripe-neutral',
    use: 'A calendar block that was skipped',
    className: 'shadow-stripe-neutral',
  },
];

function ShadowScale() {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] gap-6">
      {SHADOWS.map(shadow => (
        <li key={shadow.name} className="space-y-2">
          <div className={`h-14 rounded-lg bg-raised ${shadow.className}`} />
          <code className="block font-mono text-body-sm text-fg">{shadow.name}</code>
          <span className="text-body-sm text-fg-muted">{shadow.use}</span>
        </li>
      ))}
    </ul>
  );
}

const meta = {
  title: 'Foundations/Shadows',
  component: ShadowScale,
  tags: ['!autodocs'],
} satisfies Meta<typeof ShadowScale>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Scale: Story = {};
