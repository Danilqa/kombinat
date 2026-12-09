import { ChevronDown, ChevronUp, Search, X } from 'lucide-react';
import { useId } from 'react';
import type { KeyboardEvent } from 'react';
import { Button } from '../button';
import { Icon } from '../icon';
import { Input } from '../input';
import { tv } from '../utils';

const findBarVariants = tv({
  slots: {
    root: 'flex h-9 w-full items-center gap-1 rounded-full border border-line bg-surface pr-1 pl-3 transition-colors focus-within:border-line-strong max-sm:h-11 sm:w-80',
    count: 'shrink-0 px-1 text-body-sm text-fg-muted tabular-nums',
  },
});

const { root, count } = findBarVariants();

function getMatchCountLabel(matchCount: number, current: number): string {
  return matchCount === 0 ? 'No matches' : `${current + 1} of ${matchCount}`;
}

interface FindBarProps {
  label: string;
  value: string;
  // null while the search is still being typed, so it never shows the count of an older one.
  matchCount: number | null;
  current: number;
  onValueChange: (value: string) => void;
  onMove: (step: 1 | -1) => void;
  onClose: () => void;
}

export function FindBar({
  label,
  value,
  matchCount,
  current,
  onValueChange,
  onMove,
  onClose,
}: FindBarProps) {
  const id = useId();
  const hasSearch = value.trim() !== '';
  const canMove = matchCount !== null && matchCount > 0;

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
      event.preventDefault();
      onMove(event.shiftKey ? -1 : 1);
    }
    if (event.key === 'Escape') onClose();
  }

  return (
    <div role="search" className={root()}>
      <Icon icon={Search} size="sm" tone="muted" className="shrink-0" />
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Input
        id={id}
        value={value}
        autoFocus
        placeholder={label}
        autoComplete="off"
        spellCheck={false}
        onChange={event => onValueChange(event.target.value)}
        onKeyDown={handleKeyDown}
        look="bare"
        variant="body"
        className="h-full min-w-0 flex-1 px-1.5"
      />
      {hasSearch && (
        <>
          <span role="status" className={count()}>
            {matchCount !== null && getMatchCountLabel(matchCount, current)}
          </span>
          <Button
            variant="tertiary"
            size="icon-small"
            phoneSize="large"
            aria-disabled={!canMove || undefined}
            onClick={() => onMove(-1)}
          >
            <Icon icon={ChevronUp} size="md" />
            <span className="sr-only">Previous match</span>
          </Button>
          <Button
            variant="tertiary"
            size="icon-small"
            phoneSize="large"
            aria-disabled={!canMove || undefined}
            onClick={() => onMove(1)}
          >
            <Icon icon={ChevronDown} size="md" />
            <span className="sr-only">Next match</span>
          </Button>
        </>
      )}
      <Button variant="tertiary" size="icon-small" phoneSize="large" onClick={onClose}>
        <Icon icon={X} size="sm" />
        <span className="sr-only">Close search</span>
      </Button>
    </div>
  );
}
