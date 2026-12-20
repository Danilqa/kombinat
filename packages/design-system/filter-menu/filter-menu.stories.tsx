import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type ComponentProps } from 'react';
import { HStack } from '../primitives';
import { FilterMenu, type FilterOption } from './filter-menu';

const GROUPS: FilterOption[] = [
  { value: 'all', label: 'All routines', count: 9 },
  { value: 'on-call', label: 'On call', count: 3 },
  { value: 'releases', label: 'Releases', count: 4 },
  { value: 'none', label: 'No group', count: 2 },
];

const ROUTINES: FilterOption[] = [
  { value: '', label: 'All routines' },
  ...[
    'night-agent-tasks',
    'design-ux-issues',
    'post-release-monitoring',
    'on-call-engineer',
    'write-release-notes',
    'flaky-e2e-fixer',
    'bug-fix-pickup',
    'dead-code-cleanup',
    'notes-backup',
    'umbrella-check',
    'product-discovery',
  ].map(name => ({ value: name, label: name })),
];

const STATUSES: FilterOption[] = [
  { value: '', label: 'All statuses' },
  ...['Running', 'Waiting for limit', 'Succeeded', 'Failed', 'Timed out'].map(label => ({
    value: label.toLowerCase(),
    label,
  })),
];

const meta = {
  title: 'Components/FilterMenu',
  component: FilterMenu,
  parameters: { layout: 'centered' },
  args: {
    label: 'Group',
    pluralLabel: 'Groups',
    options: GROUPS,
    value: 'all',
    selectedLabel: null,
    onValueChange: () => {},
    onClear: () => {},
  },
} satisfies Meta<typeof FilterMenu>;

export default meta;

type Story = StoryObj<typeof meta>;

interface InteractiveFilterMenuProps extends ComponentProps<typeof FilterMenu> {}

function InteractiveFilterMenu(props: InteractiveFilterMenuProps) {
  const [value, setValue] = useState(props.value);
  const selected = props.options.find(option => option.value === value);
  return (
    <FilterMenu
      {...props}
      value={value}
      selectedLabel={value === props.options[0]?.value ? null : (selected?.label ?? null)}
      onValueChange={setValue}
      onClear={() => setValue(props.options[0]?.value ?? '')}
    />
  );
}

export const Default: Story = {
  render: args => <InteractiveFilterMenu {...args} />,
};

export const Selected: Story = {
  args: { value: 'releases', selectedLabel: 'Releases' },
};

export const Searchable: Story = {
  args: {
    label: 'Routine',
    pluralLabel: 'Routines',
    options: ROUTINES,
    value: '',
  },
  render: args => <InteractiveFilterMenu {...args} />,
};

export const LongValue: Story = {
  args: {
    label: 'Routine',
    pluralLabel: 'Routines',
    options: ROUTINES,
    value: 'post-release-monitoring',
    selectedLabel: 'post-release-monitoring',
  },
};

export const Row: Story = {
  render: () => (
    <HStack gap="2">
      <InteractiveFilterMenu
        label="Routine"
        pluralLabel="Routines"
        options={ROUTINES}
        value=""
        selectedLabel={null}
        onValueChange={() => {}}
        onClear={() => {}}
      />
      <InteractiveFilterMenu
        label="Status"
        pluralLabel="Statuses"
        options={STATUSES}
        value=""
        selectedLabel={null}
        onValueChange={() => {}}
        onClear={() => {}}
      />
    </HStack>
  ),
};
