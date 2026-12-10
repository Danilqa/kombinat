import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from '../badge';
import { Button } from '../button';
import * as Drawer from './drawer';
import { Box, Text, VStack } from '../primitives';

const NOTES = [
  { title: 'weekly-report', text: 'Sent the report to #team-updates.' },
  { title: 'dependency-updates', text: 'Opened 3 pull requests.' },
  { title: 'triage-issues', text: 'No new issues.' },
];

const meta = {
  title: 'Components/Drawer',
  component: Drawer.Root,
  subcomponents: {
    'Drawer.Trigger': Drawer.Trigger,
    'Drawer.Content': Drawer.Content,
    'Drawer.Header': Drawer.Header,
    'Drawer.Title': Drawer.Title,
    'Drawer.Close': Drawer.Close,
    'Drawer.Body': Drawer.Body,
  },
  parameters: { layout: 'centered' },
} satisfies Meta<typeof Drawer.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: args => (
    <Drawer.Root {...args}>
      <Drawer.Trigger asChild>
        <Button variant="secondary" size="small">
          Notes
        </Button>
      </Drawer.Trigger>
      <Drawer.Content>
        <Drawer.Header>
          <Drawer.Title>Notes</Drawer.Title>
          <Badge size="small" className="mr-auto">
            {NOTES.length}
          </Badge>
          <Drawer.Close />
        </Drawer.Header>
        <Drawer.Body>
          <Box as="ul" divider="default">
            {NOTES.map(note => (
              <VStack key={note.title} as="li" gap="0.5" className="px-4 py-3">
                <Text variant="body" weight="medium" tone="fg">
                  {note.title}
                </Text>
                <Text variant="body-sm" tone="secondary">
                  {note.text}
                </Text>
              </VStack>
            ))}
          </Box>
        </Drawer.Body>
      </Drawer.Content>
    </Drawer.Root>
  ),
};

export const Push: Story = {
  args: { variant: 'push' },
  parameters: { layout: 'fullscreen' },
  render: args => (
    <VStack gap="3" align="start" className="p-6 pr-safe-drawer">
      <Text as="p" variant="body" tone="secondary">
        On a screen of 1440px or wider, this page makes room for the drawer and stays in use beside
        it.
      </Text>
      <Drawer.Root {...args}>
        <Drawer.Trigger asChild>
          <Button variant="secondary" size="small">
            Notes
          </Button>
        </Drawer.Trigger>
        <Drawer.Content>
          <Drawer.Header>
            <Drawer.Title>Notes</Drawer.Title>
            <Drawer.Close />
          </Drawer.Header>
          <Drawer.Body>
            <Text as="p" variant="body" tone="secondary" className="p-4">
              {NOTES[0]?.text}
            </Text>
          </Drawer.Body>
        </Drawer.Content>
      </Drawer.Root>
    </VStack>
  ),
};
