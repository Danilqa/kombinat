import { Icon } from '../icon';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../button';
import * as DropdownMenu from './dropdown-menu';
import { Copy, MoreHorizontal, Pause, Trash2 } from 'lucide-react';
import { useState } from 'react';

const meta = {
  title: 'Components/DropdownMenu',
  component: DropdownMenu.Root,
  subcomponents: {
    'DropdownMenu.Trigger': DropdownMenu.Trigger,
    'DropdownMenu.Content': DropdownMenu.Content,
    'DropdownMenu.Group': DropdownMenu.Group,
    'DropdownMenu.Label': DropdownMenu.Label,
    'DropdownMenu.Item': DropdownMenu.Item,
    'DropdownMenu.CheckboxItem': DropdownMenu.CheckboxItem,
    'DropdownMenu.RadioGroup': DropdownMenu.RadioGroup,
    'DropdownMenu.RadioItem': DropdownMenu.RadioItem,
    'DropdownMenu.Separator': DropdownMenu.Separator,
    'DropdownMenu.ScrollArea': DropdownMenu.ScrollArea,
    'DropdownMenu.Search': DropdownMenu.Search,
    'DropdownMenu.Empty': DropdownMenu.Empty,
  },
  parameters: { layout: 'centered' },
} satisfies Meta<typeof DropdownMenu.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Actions: Story = {
  render: args => (
    <DropdownMenu.Root {...args}>
      <DropdownMenu.Trigger asChild>
        <Button variant="tertiary" size="icon-small" aria-label="Routine actions">
          <Icon icon={MoreHorizontal} size="sm" />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content>
        <DropdownMenu.Item>
          <Icon icon={Pause} size="sm" />
          Pause
        </DropdownMenu.Item>
        <DropdownMenu.Item>
          <Icon icon={Copy} size="sm" />
          Copy the file path
        </DropdownMenu.Item>
        <DropdownMenu.Separator />
        <DropdownMenu.Item disabled>
          <Icon icon={Trash2} size="sm" />
          Delete
        </DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  ),
};

function FiltersMenu() {
  const [isFailedOnly, setIsFailedOnly] = useState(false);
  const [agent, setAgent] = useState('all');
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button variant="secondary" size="small">
          Filter
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content>
        <DropdownMenu.CheckboxItem checked={isFailedOnly} onCheckedChange={setIsFailedOnly}>
          Failed only
        </DropdownMenu.CheckboxItem>
        <DropdownMenu.Separator />
        <DropdownMenu.Label>Agent</DropdownMenu.Label>
        <DropdownMenu.RadioGroup value={agent} onValueChange={setAgent}>
          <DropdownMenu.RadioItem value="all">All agents</DropdownMenu.RadioItem>
          <DropdownMenu.RadioItem value="claude">Claude</DropdownMenu.RadioItem>
          <DropdownMenu.RadioItem value="codex">Codex</DropdownMenu.RadioItem>
        </DropdownMenu.RadioGroup>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}

export const Filters: Story = {
  render: () => <FiltersMenu />,
};

const GROUPS = [
  'Daily digests',
  'Dependency updates',
  'Docs',
  'Inbox triage',
  'Incident review',
  'Marketing',
  'On call',
  'Release train',
  'Repo care',
  'Sales follow-ups',
  'Security',
  'Support',
  'Weekly reports',
];

interface ScrollableMenuProps {
  groups: string[];
}

function ScrollableMenu({ groups }: ScrollableMenuProps) {
  const [group, setGroup] = useState('All');
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button variant="secondary" size="small">
          Group
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align="start">
        <DropdownMenu.Label>Groups</DropdownMenu.Label>
        <DropdownMenu.ScrollArea>
          <DropdownMenu.RadioGroup value={group} onValueChange={setGroup}>
            {groups.map(name => (
              <DropdownMenu.RadioItem key={name} value={name}>
                {name}
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.ScrollArea>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}

export const Scrollable: Story = {
  render: () => <ScrollableMenu groups={GROUPS.slice(0, 8)} />,
};

interface SearchableMenuProps {
  groups: string[];
}

function SearchableMenu({ groups }: SearchableMenuProps) {
  const [group, setGroup] = useState('All');
  const [search, setSearch] = useState('');
  const foundGroups = groups.filter(name => name.toLowerCase().includes(search.toLowerCase()));
  return (
    <DropdownMenu.Root
      onOpenChange={isOpen => {
        if (isOpen) setSearch('');
      }}
    >
      <DropdownMenu.Trigger asChild>
        <Button variant="secondary" size="small">
          Group
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align="start">
        <DropdownMenu.Search
          aria-label="Search groups"
          placeholder="Search groups"
          value={search}
          onChange={event => setSearch(event.target.value)}
        />
        {foundGroups.length === 0 ? (
          <DropdownMenu.Empty>No groups match</DropdownMenu.Empty>
        ) : (
          <DropdownMenu.ScrollArea>
            <DropdownMenu.RadioGroup value={group} onValueChange={setGroup}>
              {foundGroups.map(name => (
                <DropdownMenu.RadioItem key={name} value={name}>
                  {name}
                </DropdownMenu.RadioItem>
              ))}
            </DropdownMenu.RadioGroup>
          </DropdownMenu.ScrollArea>
        )}
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}

export const Searchable: Story = {
  render: () => <SearchableMenu groups={GROUPS} />,
};
