import type { Ref } from 'react';
import { Eraser, Pencil, Undo2 } from 'lucide-react';
import { Button } from 'design-system';
import { HStack } from 'design-system/primitives';

interface MemoryActionsProps {
  isEmpty: boolean;
  hasClearedText: boolean;
  isPending: boolean;
  editButtonRef: Ref<HTMLButtonElement>;
  undoButtonRef: Ref<HTMLButtonElement>;
  onEdit: () => void;
  onUndo: () => void;
  onClear: () => void;
}

export function MemoryActions({
  isEmpty,
  hasClearedText,
  isPending,
  editButtonRef,
  undoButtonRef,
  onEdit,
  onUndo,
  onClear,
}: MemoryActionsProps) {
  return (
    <HStack align="center" gap="1" className="ml-auto shrink-0">
      <Button
        ref={editButtonRef}
        variant="tertiary"
        size="small"
        phoneSize="large"
        onClick={onEdit}
      >
        <Pencil aria-hidden="true" />
        {isEmpty ? 'Write notes' : 'Edit'}
      </Button>
      {hasClearedText && isEmpty ? (
        <Button
          ref={undoButtonRef}
          variant="tertiary"
          size="small"
          phoneSize="large"
          aria-disabled={isPending || undefined}
          onClick={onUndo}
        >
          <Undo2 aria-hidden="true" />
          Undo
        </Button>
      ) : (
        !isEmpty && (
          <Button
            variant="tertiary"
            size="small"
            phoneSize="large"
            aria-disabled={isPending || undefined}
            onClick={onClear}
          >
            <Eraser aria-hidden="true" />
            Clear
          </Button>
        )
      )}
    </HStack>
  );
}
