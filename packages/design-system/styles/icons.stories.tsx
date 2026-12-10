import type { Meta, StoryObj } from '@storybook/react-vite';
import { Check } from 'lucide-react';
import { Icon } from '../icon';
import { Grid, Box, HStack, Text } from '../primitives';

interface IconStep {
  size: '2xs' | 'xs' | 'sm' | 'md' | 'lg';
  px: number;
  use: string;
}

const SIZES: IconStep[] = [
  { size: '2xs', px: 10, use: 'Calendar blocks and the legend, with a thicker line' },
  { size: 'xs', px: 12, use: 'Badges and links that leave the app' },
  { size: 'sm', px: 14, use: 'Buttons, tabs, menu items and the nav' },
  { size: 'md', px: 16, use: 'Callouts, command items and disclosure chevrons' },
  { size: 'lg', px: 18, use: 'The dock, above a label, with a thinner line' },
];

function IconScale() {
  return (
    <Grid as="dl" align="center" gapX="6" gapY="3" className="max-w-3xl grid-cols-[8rem_3rem_1fr]">
      {SIZES.map(step => (
        <Box key={step.size} className="contents">
          <HStack as="dt" font="mono" variant="body-sm" tone="fg" align="center" gap="3">
            <Icon icon={Check} size={step.size} />
            {step.size}
          </HStack>
          <Text as="dd" font="mono" variant="body-sm" tone="muted">
            {step.px}px
          </Text>
          <Text as="dd" variant="body" tone="secondary">
            {step.use}
          </Text>
        </Box>
      ))}
    </Grid>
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
