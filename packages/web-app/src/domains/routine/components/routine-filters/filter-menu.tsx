import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button, DropdownMenu, Icon } from 'design-system';
import { Text } from 'design-system/primitives';
import { checkMatchesSearch } from 'utils/search';

const MAX_OPTIONS_WITHOUT_SEARCH = 10;

export interface FilterOption {
  value: string;
  label: string;
  count?: number;
}

interface FilterMenuOptionProps extends FilterOption {}

function FilterMenuOption({ value, label, count }: FilterMenuOptionProps) {
  return (
    <DropdownMenu.RadioItem value={value} className="gap-6">
      <Text className="min-w-0 truncate">{label}</Text>
      {count !== undefined && (
        <Text tone="muted" isNumeric className="ml-auto">
          {count}
        </Text>
      )}
    </DropdownMenu.RadioItem>
  );
}

interface FilterMenuProps {
  label: string;
  pluralLabel: string;
  options: FilterOption[];
  value: string;
  selectedLabel: string | null;
  onValueChange: (value: string) => void;
}

export function FilterMenu({
  label,
  pluralLabel,
  options,
  value,
  selectedLabel,
  onValueChange,
}: FilterMenuProps) {
  const [search, setSearch] = useState('');
  const hasSearch = options.length > MAX_OPTIONS_WITHOUT_SEARCH;
  const foundOptions = options.filter(option =>
    checkMatchesSearch(search, [option.label, option.value]),
  );
  return (
    <DropdownMenu.Root
      onOpenChange={isOpen => {
        if (isOpen) setSearch('');
      }}
    >
      <DropdownMenu.Trigger asChild>
        <Button variant="secondary" size="small" className="max-w-full">
          {selectedLabel === null ? (
            label
          ) : (
            <>
              <Text tone="muted">{label}: </Text>
              <Text className="truncate">{selectedLabel}</Text>
            </>
          )}
          <Icon
            size="sm"
            icon={ChevronDown}
            tone="muted"
            className="transition-transform duration-md ease-out-quint group-data-[state=open]/button:rotate-180"
          />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align="start" collisionPadding={16} className="max-w-screen-inset">
        {hasSearch ? (
          <DropdownMenu.Search
            aria-label={`Search ${pluralLabel.toLowerCase()}`}
            placeholder={`Search ${pluralLabel.toLowerCase()}`}
            value={search}
            onChange={event => setSearch(event.target.value)}
          />
        ) : (
          <DropdownMenu.Label>{pluralLabel}</DropdownMenu.Label>
        )}
        {foundOptions.length === 0 ? (
          <DropdownMenu.Empty>No {pluralLabel.toLowerCase()} match</DropdownMenu.Empty>
        ) : (
          <DropdownMenu.ScrollArea>
            <DropdownMenu.RadioGroup value={value} onValueChange={onValueChange}>
              {foundOptions.map(option => (
                <FilterMenuOption key={option.value} {...option} />
              ))}
            </DropdownMenu.RadioGroup>
          </DropdownMenu.ScrollArea>
        )}
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}
