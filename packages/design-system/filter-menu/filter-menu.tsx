import { useRef, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { checkMatchesSearch } from 'utils/search';
import { Button } from '../button';
import { DropdownMenu } from '../dropdown-menu';
import { Icon } from '../icon';
import { cn } from '../utils';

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
  onClear: () => void;
}

export function FilterMenu({
  label,
  pluralLabel,
  options,
  value,
  selectedLabel,
  onValueChange,
  onClear,
}: FilterMenuProps) {
  const [search, setSearch] = useState('');
  const triggerRef = useRef<HTMLButtonElement>(null);
  const isSelected = selectedLabel !== null;
  const hasSearch = options.length > MAX_OPTIONS_WITHOUT_SEARCH;
  const foundOptions = options.filter(option =>
    checkMatchesSearch(search, [option.label, option.value]),
  );
  const shownLabel = isSelected ? `${label}: ${selectedLabel}` : label;
  // Every label the pill can show takes the same cell, so the pill keeps the width of the longest.
  const sizes = [shownLabel, ...options.map(option => `${label}: ${option.label}`)];
  return (
    <div data-slot="filter-menu" className="relative flex max-w-56 shrink-0 max-sm:max-w-42">
      <DropdownMenu.Root
        onOpenChange={isOpen => {
          if (isOpen) setSearch('');
        }}
      >
        <DropdownMenu.Trigger asChild>
          <Button
            ref={triggerRef}
            variant="soft"
            size="medium"
            phoneSize="medium"
            isTextFixed
            title={isSelected ? shownLabel : undefined}
            className="min-w-0 shrink pr-2.5 pl-4 max-sm:pr-2.5 max-sm:pl-4"
          >
            <span className="grid min-w-0 grow text-left">
              {sizes.map((size, index) => (
                <span
                  key={index}
                  aria-hidden
                  className="invisible col-start-1 row-start-1 truncate text-box-cap"
                >
                  {size}
                </span>
              ))}
              <span className="col-start-1 row-start-1 truncate text-box-cap">
                {isSelected ? (
                  <>
                    <span className="text-fg-muted">{label}: </span>
                    {selectedLabel}
                  </>
                ) : (
                  label
                )}
              </span>
            </span>
            <Icon
              size="sm"
              icon={ChevronDown}
              tone="muted"
              className={cn(
                'transition-transform duration-md ease-out-quint group-data-[state=open]/button:rotate-180',
                isSelected && 'invisible',
              )}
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
      {isSelected && (
        <Button
          variant="soft"
          size="medium"
          phoneSize="medium"
          tapArea="vertical"
          className="absolute inset-y-0 right-0 bg-transparent pr-2.5 pl-1.5 max-sm:pr-2.5 max-sm:pl-1.5 interactive:active:scale-100"
          aria-label={`Clear the ${label.toLowerCase()} filter`}
          onClick={event => {
            triggerRef.current?.focus({ preventScroll: true, focusVisible: event.detail === 0 });
            onClear();
          }}
        >
          <Icon size="sm" icon={X} />
        </Button>
      )}
    </div>
  );
}
