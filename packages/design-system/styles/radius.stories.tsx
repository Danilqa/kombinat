import type { Meta, StoryObj } from '@storybook/react-vite';

interface Radius {
  name: string;
  value: string;
  className: string;
}

const RADII: Radius[] = [
  { name: 'rounded-xs', value: '2px', className: 'rounded-xs' },
  { name: 'rounded-sm', value: '4px', className: 'rounded-sm' },
  { name: 'rounded-md', value: '6px', className: 'rounded-md' },
  { name: 'rounded-lg', value: '8px', className: 'rounded-lg' },
  { name: 'rounded-xl', value: '12px', className: 'rounded-xl' },
  { name: 'rounded-xl-inner', value: '11px', className: 'rounded-xl-inner' },
  { name: 'rounded-2xl', value: '16px', className: 'rounded-2xl' },
  { name: 'rounded-full', value: 'pill', className: 'rounded-full' },
];

function RadiusScale() {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-4">
      {RADII.map(radius => (
        <li key={radius.name} className="space-y-1.5">
          <div className={`h-14 border border-line-strong bg-raised ${radius.className}`} />
          <code className="block font-mono text-body-sm text-fg">{radius.name}</code>
          <span className="text-body-sm text-fg-muted">{radius.value}</span>
        </li>
      ))}
    </ul>
  );
}

const meta = {
  title: 'Foundations/Radius',
  component: RadiusScale,
  tags: ['!autodocs'],
} satisfies Meta<typeof RadiusScale>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Scale: Story = {};
