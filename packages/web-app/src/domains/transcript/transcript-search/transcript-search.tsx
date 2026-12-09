import { ChevronDown, ChevronUp, Search, X } from 'lucide-react';
import { useId } from 'react';
import type { KeyboardEvent } from 'react';
import { Button, Icon, Input } from 'design-system';
import { HStack, Text } from 'design-system/primitives';

function getMatchCountLabel(matchCount: number, current: number): string {
  return matchCount === 0 ? 'No matches' : `${current + 1} of ${matchCount}`;
}

interface TranscriptSearchProps {
  value: string;
  // null while the search is still being typed, so it never shows the count of an older one.
  matchCount: number | null;
  current: number;
  onValueChange: (value: string) => void;
  onMove: (step: 1 | -1) => void;
  onClose: () => void;
}

export function TranscriptSearch({
  value,
  matchCount,
  current,
  onValueChange,
  onMove,
  onClose,
}: TranscriptSearchProps) {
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
    <HStack
      role="search"
      radius="full"
      borderSide="all"
      border="default"
      surface="surface"
      focusWithinBorder="strong"
      align="center"
      gap="1"
      className="h-9 w-full pr-1 pl-3 transition-colors max-sm:h-11 sm:w-80"
    >
      <Icon icon={Search} size="sm" tone="muted" className="shrink-0" />
      <Text htmlFor={id} as="label" className="sr-only">
        Search the transcript
      </Text>
      <Input
        id={id}
        value={value}
        autoFocus
        placeholder="Search the transcript"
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
          <Text role="status" variant="body-sm" tone="muted" isNumeric className="shrink-0 px-1">
            {matchCount !== null && getMatchCountLabel(matchCount, current)}
          </Text>
          <Button
            variant="tertiary"
            size="icon-small"
            phoneSize="large"
            aria-disabled={!canMove || undefined}
            onClick={() => onMove(-1)}
          >
            <Icon icon={ChevronUp} size="md" />
            <Text className="sr-only">Previous match</Text>
          </Button>
          <Button
            variant="tertiary"
            size="icon-small"
            phoneSize="large"
            aria-disabled={!canMove || undefined}
            onClick={() => onMove(1)}
          >
            <Icon icon={ChevronDown} size="md" />
            <Text className="sr-only">Next match</Text>
          </Button>
        </>
      )}
      <Button variant="tertiary" size="icon-small" phoneSize="large" onClick={onClose}>
        <Icon icon={X} size="sm" />
        <Text className="sr-only">Close search</Text>
      </Button>
    </HStack>
  );
}
