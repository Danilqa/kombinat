import type { Meta, StoryObj } from '@storybook/react-vite';

interface Layer {
  name: string;
  value: number;
  use: string;
}

const LAYERS: Layer[] = [
  { name: 'z-skip-link', value: 100, use: 'The skip link, above everything' },
  { name: 'z-overlay', value: 50, use: 'The app header, popovers, menus, tooltips and dialogs' },
  { name: 'z-floating', value: 40, use: 'The update card and the sticky days of the calendar' },
  { name: 'z-header', value: 30, use: 'The page header' },
  { name: 'z-sticky', value: 20, use: 'Section headers and the bar of the run chat' },
  {
    name: 'z-raised',
    value: 10,
    use: 'Sticky table headers, sticky form footers and calendar blocks',
  },
  { name: 'z-marker', value: 5, use: 'The current-time line of the calendar' },
  { name: 'z-fade', value: 1, use: 'The fade under the page header' },
  { name: 'z-behind', value: -10, use: 'A decoration behind its parent' },
];

function LayerScale() {
  return (
    <dl className="grid max-w-3xl grid-cols-[8rem_3rem_1fr] items-baseline gap-x-6 gap-y-3">
      {LAYERS.map(layer => (
        <div key={layer.name} className="contents">
          <dt className="font-mono text-body-sm text-fg">{layer.name}</dt>
          <dd className="font-mono text-body-sm text-fg-muted">{layer.value}</dd>
          <dd className="text-body text-fg-secondary">{layer.use}</dd>
        </div>
      ))}
    </dl>
  );
}

const meta = {
  title: 'Foundations/Layers',
  component: LayerScale,
  tags: ['!autodocs'],
} satisfies Meta<typeof LayerScale>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Scale: Story = {};
