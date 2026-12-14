import type { Meta, StoryObj } from '@storybook/react-vite';
import { Grid, Box, Text } from '../primitives';

interface TextStyle {
  name: string;
  className: string;
}

const TEXT_STYLES: TextStyle[] = [
  { name: 'hero', className: 'text-hero' },
  { name: 'display', className: 'text-display' },
  { name: 'title-lg', className: 'text-title-lg' },
  { name: 'title-md', className: 'text-title-md' },
  { name: 'title-sm', className: 'text-title-sm' },
  { name: 'body', className: 'text-body' },
  { name: 'body-sm', className: 'text-body-sm' },
  { name: 'caption', className: 'text-caption' },
  { name: 'nav', className: 'text-nav' },
  { name: 'nav-sm', className: 'text-nav-sm' },
  { name: 'nav-xs', className: 'text-nav-xs' },
  { name: 'eyebrow', className: 'eyebrow' },
];

function TypeScale() {
  return (
    <Grid as="dl" align="baseline" gapX="6" gapY="4" className="grid-cols-[8rem_1fr]">
      {TEXT_STYLES.map(style => (
        <Box key={style.name} className="contents">
          <Text as="dt" font="mono" variant="body-sm" tone="muted">
            {style.name}
          </Text>
          <Text as="dd" className={`text-fg ${style.className}`}>
            Run agents on a schedule or webhook
          </Text>
        </Box>
      ))}
      <Box className="contents">
        <Text as="dt" font="mono" variant="body-sm" tone="muted">
          font-mono
        </Text>
        <Text as="dd" font="mono" variant="body" tone="fg">
          0 9 * * 1 · routines/weekly-report.md
        </Text>
      </Box>
    </Grid>
  );
}

const meta = {
  title: 'Foundations/Typography',
  component: TypeScale,
  tags: ['!autodocs'],
} satisfies Meta<typeof TypeScale>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Scale: Story = {};
