import {
  useDeferredValue,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type SubmitEvent,
} from 'react';
import { Card, EmptyState, Markdown } from 'design-system';
import { HStack, Text, Box } from 'design-system/primitives';
import { MEMORY_MAX_LENGTH } from 'domains/routine/constants';
import type { RoutineName } from 'domains/routine/ids';
import type { RoutineMemory } from 'domains/routine/types';
import type { RunId } from 'domains/run/ids';
import { useSaveRoutineMemory } from '../../queries';
import { MemoryActions } from './memory-actions';
import { MemoryEditor } from './memory-editor';
import { MemoryStatusLine } from './memory-status-line';

interface MemoryPanelProps {
  routine: RoutineName;
  memory: RoutineMemory;
  lastRunId: RunId | null;
  isRunning: boolean;
}

export function MemoryPanel({ routine, memory, lastRunId, isRunning }: MemoryPanelProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const [clearedText, setClearedText] = useState<string | null>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const undoButton = useRef<HTMLButtonElement>(null);
  const notesField = useRef<HTMLTextAreaElement>(null);
  const save = useSaveRoutineMemory(routine);
  const isEmpty = memory.text === '';
  // Long notes take a moment to render, which happens after the page shows.
  const shownText = useDeferredValue(memory.text, '');
  const isEditing = draft !== null;
  const isTooLong = draft !== null && draft.length > MEMORY_MAX_LENGTH;

  // New notes go at the end, so the caret starts there.
  useLayoutEffect(() => {
    const field = notesField.current;
    if (isEditing && field !== null)
      field.setSelectionRange(field.value.length, field.value.length);
  }, [isEditing]);

  function saveText(text: string, onSaved: () => void) {
    if (save.isPending) return;
    save.mutate(text, { onSuccess: onSaved });
  }

  function startEditing() {
    save.reset();
    setClearedText(null);
    setDraft(memory.text);
  }

  // The buttons that had the focus unmount, so it moves to the one that takes their place.
  function stopEditing() {
    setDraft(null);
    requestAnimationFrame(() => editButton.current?.focus());
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (draft !== null && !isTooLong) saveText(draft, stopEditing);
  }

  function cancelOnEscape(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === 'Escape' && draft === memory.text) stopEditing();
  }

  function clear() {
    const text = memory.text;
    saveText('', () => {
      setClearedText(text);
      requestAnimationFrame(() => undoButton.current?.focus());
    });
  }

  function undo() {
    if (clearedText === null) return;
    saveText(clearedText, () => {
      setClearedText(null);
      requestAnimationFrame(() => editButton.current?.focus());
    });
  }

  if (draft !== null) {
    return (
      <MemoryEditor
        routine={routine}
        memory={memory}
        lastRunId={lastRunId}
        isRunning={isRunning}
        draft={draft}
        isTooLong={isTooLong}
        isPending={save.isPending}
        error={save.error}
        notesFieldRef={notesField}
        onDraftChange={setDraft}
        onSubmit={submit}
        onKeyDown={cancelOnEscape}
        onCancel={stopEditing}
      />
    );
  }

  return (
    <Box className="space-y-3">
      <Card.Root>
        <HStack
          borderSide="bottom"
          border="default"
          variant="body-sm"
          tone="muted"
          isWrapping
          align="center"
          className="gap-x-3 gap-y-1 px-6 py-2.5"
        >
          <Text className="min-w-48 flex-1">
            <MemoryStatusLine
              routine={routine}
              memory={memory}
              lastRunId={lastRunId}
              error={save.error}
            />
          </Text>
          <MemoryActions
            isEmpty={isEmpty}
            hasClearedText={clearedText !== null}
            isPending={save.isPending}
            editButtonRef={editButton}
            undoButtonRef={undoButton}
            onEdit={startEditing}
            onUndo={undo}
            onClear={clear}
          />
        </HStack>
        {isEmpty ? (
          <EmptyState>No notes yet. The next run starts them.</EmptyState>
        ) : (
          <Box className="p-6">
            <Markdown source={shownText} minHeadingLevel={3} />
          </Box>
        )}
      </Card.Root>
      <Text as="p" variant="body-sm" tone="muted" className="px-1">
        The agent reads these notes before each run and updates them at the end. They stay on this
        machine, in{' '}
        <Text as="code" font="mono" className="break-all">
          {memory.file}
        </Text>
        , not in git.
      </Text>
    </Box>
  );
}
