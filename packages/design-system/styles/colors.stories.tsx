import type { Meta, StoryObj } from '@storybook/react-vite';
import { Box, Text, Grid } from '../primitives';

interface Swatch {
  name: string;
  className: string;
}

interface SwatchGroup {
  title: string;
  swatches: Swatch[];
}

const GROUPS: SwatchGroup[] = [
  {
    title: 'Surfaces',
    swatches: [
      { name: 'page', className: 'bg-page' },
      { name: 'surface', className: 'bg-surface' },
      { name: 'showcase', className: 'bg-showcase' },
      { name: 'raised', className: 'bg-raised' },
      { name: 'overlay', className: 'bg-overlay' },
      { name: 'selected', className: 'bg-selected' },
      { name: 'hover', className: 'bg-hover' },
      { name: 'pressed', className: 'bg-pressed' },
      { name: 'scrim', className: 'bg-scrim' },
      { name: 'glass', className: 'bg-glass' },
      { name: 'glass-light', className: 'bg-glass-light' },
      { name: 'glass-overlay', className: 'bg-glass-overlay' },
      { name: 'shade', className: 'bg-shade' },
    ],
  },
  {
    title: 'Lines',
    swatches: [
      { name: 'line-faint', className: 'bg-line-faint' },
      { name: 'line', className: 'bg-line' },
      { name: 'line-strong', className: 'bg-line-strong' },
    ],
  },
  {
    title: 'Text',
    swatches: [
      { name: 'fg', className: 'bg-fg' },
      { name: 'fg-prose', className: 'bg-fg-prose' },
      { name: 'fg-secondary', className: 'bg-fg-secondary' },
      { name: 'fg-muted', className: 'bg-fg-muted' },
      { name: 'fg-faint', className: 'bg-fg-faint' },
    ],
  },
  {
    title: 'Status',
    swatches: [
      { name: 'positive', className: 'bg-positive' },
      { name: 'negative', className: 'bg-negative' },
      { name: 'warning', className: 'bg-warning' },
      { name: 'info', className: 'bg-info' },
      { name: 'positive-soft', className: 'bg-positive-soft' },
      { name: 'negative-soft', className: 'bg-negative-soft' },
      { name: 'warning-soft', className: 'bg-warning-soft' },
      { name: 'info-soft', className: 'bg-info-soft' },
      { name: 'neutral-soft', className: 'bg-neutral-soft' },
      { name: 'info-line', className: 'bg-info-line' },
    ],
  },
  {
    title: 'Brand',
    swatches: [
      { name: 'brand-violet', className: 'bg-brand-violet' },
      { name: 'brand-pink', className: 'bg-brand-pink' },
      { name: 'brand-peach', className: 'bg-brand-peach' },
      { name: 'brand-flow', className: 'bg-brand-flow' },
      { name: 'white', className: 'bg-white' },
    ],
  },
];

function Palette() {
  return (
    <Box className="space-y-8">
      {GROUPS.map(group => (
        <Box as="section" key={group.title}>
          <Text as="h2" variant="title-sm" tone="fg" className="mb-3">
            {group.title}
          </Text>
          <Grid as="ul" gap="4" className="grid-cols-[repeat(auto-fill,minmax(9rem,1fr))]">
            {group.swatches.map(swatch => (
              <Box key={swatch.name} as="li" className="space-y-1.5">
                <Box className={`h-14 rounded-lg border border-line-strong ${swatch.className}`} />
                <Text as="code" font="mono" variant="body-sm" tone="secondary">
                  {swatch.name}
                </Text>
              </Box>
            ))}
          </Grid>
        </Box>
      ))}
    </Box>
  );
}

const meta = {
  title: 'Foundations/Colors',
  component: Palette,
  tags: ['!autodocs'],
} satisfies Meta<typeof Palette>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Tokens: Story = {};
