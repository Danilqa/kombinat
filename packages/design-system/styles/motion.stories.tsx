import type { Meta, StoryObj } from '@storybook/react-vite';
import { Box, Text, Grid } from '../primitives';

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
    <Box className="space-y-4">
      <Text as="p" variant="body" tone="secondary" className="max-w-xl">
        Hover a row to play its duration with ease-out-quint. delay-* and animation-duration-* take
        the same steps.
      </Text>
      <Grid
        as="dl"
        align="center"
        gapX="6"
        gapY="3"
        className="max-w-3xl grid-cols-[8rem_4rem_1fr_12rem]"
      >
        {DURATIONS.map(duration => (
          <Box key={duration.name} className="group contents">
            <Text as="dt" font="mono" variant="body-sm" tone="fg">
              {duration.name}
            </Text>
            <Text as="dd" font="mono" variant="body-sm" tone="muted">
              {duration.ms}ms
            </Text>
            <Text as="dd" variant="body" tone="secondary">
              {duration.use}
            </Text>
            <Box as="dd" radius="full" surface="raised" className="h-3">
              <Box
                className={`size-3 rounded-full bg-info transition-transform ease-out-quint group-hover:translate-x-44 ${duration.className}`}
              />
            </Box>
          </Box>
        ))}
      </Grid>
    </Box>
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
