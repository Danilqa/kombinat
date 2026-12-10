import type { Meta, StoryObj } from '@storybook/react-vite';
import { HStack } from '../primitives';
import { NavPill } from './nav-pill';

const meta = {
  title: 'Components/NavPill',
  component: NavPill,
  args: { isActive: false, children: <a href="#runs">Runs</a> },
  argTypes: { isActive: { control: 'boolean' } },
} satisfies Meta<typeof NavPill>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Navigation: Story = {
  render: () => (
    <HStack as="nav" gap="1" aria-label="Main">
      <NavPill isActive>
        <a href="#routines" aria-current="page">
          Routines
        </a>
      </NavPill>
      <NavPill isActive={false}>
        <a href="#runs">Runs</a>
      </NavPill>
      <NavPill isActive={false}>
        <a href="#calendar">Calendar</a>
      </NavPill>
    </HStack>
  ),
};
