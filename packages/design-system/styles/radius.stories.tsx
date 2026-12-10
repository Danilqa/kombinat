import type { Meta, StoryObj } from '@storybook/react-vite';
import { Grid, Box, Text } from '../primitives';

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
    <Grid as="ul" gap="4" className="grid-cols-[repeat(auto-fill,minmax(9rem,1fr))]">
      {RADII.map(radius => (
        <Box key={radius.name} as="li" className="space-y-1.5">
          <Box className={`h-14 border border-line-strong bg-raised ${radius.className}`} />
          <Text as="code" font="mono" variant="body-sm" tone="fg" className="block">
            {radius.name}
          </Text>
          <Text variant="body-sm" tone="muted">
            {radius.value}
          </Text>
        </Box>
      ))}
    </Grid>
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
