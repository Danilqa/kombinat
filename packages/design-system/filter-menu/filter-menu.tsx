import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { checkMatchesSearch } from 'utils/search';
import { Button } from '../button';
import { DropdownMenu } from '../dropdown-menu';
import { Icon } from '../icon';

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
      <span className="min-w-0 truncate">{label}</span>
      {count !== undefined && <span className="ml-auto text-fg-muted tabular-nums">{count}</span>}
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
        <Button
          variant="soft"
          size="medium"
          phoneSize="medium"
          isTextFixed
          className="max-w-full max-sm:px-4"
        >
          {selectedLabel === null ? (
            <span className="text-box-cap">{label}</span>
          ) : (
            <>
              <span className="text-fg-muted text-box-cap">{label}: </span>
              <span className="overflow-x-clip text-ellipsis whitespace-nowrap text-box-cap">
                {selectedLabel}
              </span>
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
