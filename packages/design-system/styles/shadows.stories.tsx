import type { Meta, StoryObj } from '@storybook/react-vite';
import { Grid, Box, Text } from '../primitives';

interface Shadow {
  name: string;
  use: string;
  className: string;
}

const SHADOWS: Shadow[] = [
  { name: 'shadow-popover', use: 'Popovers, menus and dialogs', className: 'shadow-popover' },
  { name: 'shadow-dock', use: 'The dock, with a lit top edge', className: 'shadow-dock' },
  { name: 'shadow-focus', use: 'The focus ring of the base layer', className: 'shadow-focus' },
  { name: 'shadow-highlight', use: 'The top edge of a raised card', className: 'shadow-highlight' },
  {
    name: 'shadow-row',
    use: 'The outline of a hovered table row, on its middle cells',
    className: 'shadow-row',
  },
  { name: 'shadow-row-start', use: 'The same on the first cell', className: 'shadow-row-start' },
  { name: 'shadow-row-end', use: 'The same on the last cell', className: 'shadow-row-end' },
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
    <Grid as="ul" gap="6" className="grid-cols-[repeat(auto-fill,minmax(12rem,1fr))]">
      {SHADOWS.map(shadow => (
        <Box key={shadow.name} as="li" className="space-y-2">
          <Box className={`h-14 rounded-lg bg-raised ${shadow.className}`} />
          <Text as="code" font="mono" variant="body-sm" tone="fg" className="block">
            {shadow.name}
          </Text>
          <Text variant="body-sm" tone="muted">
            {shadow.use}
          </Text>
        </Box>
      ))}
    </Grid>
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
