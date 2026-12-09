import {
  useDeferredValue,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type SubmitEvent,
} from 'react';
import { Eraser, Loader, Pencil, Undo2 } from 'lucide-react';
import { Link } from 'react-router';
import {
  Button,
  Card,
  EmptyState,
  Icon,
  Markdown,
  PromptEditor,
  RelativeTime,
} from 'design-system';
import { HStack, Text, Box } from 'design-system/primitives';
import { MEMORY_MAX_LENGTH } from 'domains/routine/constants';
import type { RoutineName } from 'domains/routine/ids';
import type { RoutineMemory } from 'domains/routine/types';
import { getMemoryAuthorLabel, getMemoryChangeVerb } from 'domains/routine/utils';
import type { RunId } from 'domains/run/ids';
import { getRunPath } from '@web-app/paths';
import { useSaveRoutineMemory } from '../queries';

const FORM_ID = 'memory-notes';

interface MemoryChangeLineProps {
  routine: RoutineName;
  memory: RoutineMemory;
  lastRunId: RunId | null;
}

function MemoryChangeLine({ routine, memory, lastRunId }: MemoryChangeLineProps) {
  const { change } = memory;
  if (change === null) return null;
  const author = getMemoryAuthorLabel(change, lastRunId);
  const hasCounts = change.added !== null && change.removed !== null && memory.text !== '';
  return (
    <Text className="min-w-0">
      {getMemoryChangeVerb(memory)} by{' '}
      {change.runId === null ? (
        <Text tone="secondary">{author}</Text>
      ) : (
        <Text asChild hasHoverUnderline tone="secondary" hoverTone="fg">
          <Link to={getRunPath(routine, change.runId)}>{author}</Link>
        </Text>
      )}{' '}
      <RelativeTime iso={change.at} isFocusable />
      {hasCounts && (
        <Text isNumeric>
          {' · '}
          <Text tone="positive">+{change.added}</Text>{' '}
          <Text tone="negative">−{change.removed}</Text> lines
        </Text>
      )}
    </Text>
  );
}

interface MemoryStatusLineProps extends MemoryChangeLineProps {
  error: Error | null;
}

function MemoryStatusLine({ error, ...props }: MemoryStatusLineProps) {
  if (error) {
    return (
      <Text role="alert" tone="negative" className="min-w-0 wrap-break-word">
        {error.message}
      </Text>
    );
  }
  return <MemoryChangeLine {...props} />;
}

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
      <Box
        id={FORM_ID}
        onSubmit={submit}
        onKeyDown={cancelOnEscape}
        as="form"
        className="space-y-3"
      >
        <PromptEditor
          ref={notesField}
          value={draft}
          onChange={setDraft}
          label="Notes"
          submitLabel="save"
          placeholder="What should the next run know? Such as what to skip or where to start."
          autoFocus
          header={
            <>
              <Text className="min-w-48 flex-1">
                <MemoryStatusLine
                  routine={routine}
                  memory={memory}
                  lastRunId={lastRunId}
                  error={save.error}
                />
              </Text>
              <HStack align="center" gap="2" className="ml-auto shrink-0">
                <Button
                  type="button"
                  variant="tertiary"
                  size="small"
                  phoneSize="large"
                  onClick={stopEditing}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  form={FORM_ID}
                  size="small"
                  phoneSize="large"
                  aria-disabled={save.isPending || isTooLong || undefined}
                >
                  {save.isPending && <Icon icon={Loader} size="sm" spin="regular" />}
                  Save
                </Button>
              </HStack>
            </>
          }
          footer={
            <Text className="min-w-0 truncate">
              {isRunning ? "A run is at work. It won't change notes you save now." : memory.file}
            </Text>
          }
        />
        {isTooLong && (
          <Text role="alert" as="p" variant="body-sm" tone="negative" className="px-1">
            Notes can be up to {MEMORY_MAX_LENGTH.toLocaleString('en')} characters. Shorten them to
            save.
          </Text>
        )}
      </Box>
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
          <HStack align="center" gap="1" className="ml-auto shrink-0">
            <Button
              ref={editButton}
              variant="tertiary"
              size="small"
              phoneSize="large"
              onClick={startEditing}
            >
              <Pencil aria-hidden="true" />
              {isEmpty ? 'Write notes' : 'Edit'}
            </Button>
            {clearedText !== null && isEmpty ? (
              <Button
                ref={undoButton}
                variant="tertiary"
                size="small"
                phoneSize="large"
                aria-disabled={save.isPending || undefined}
                onClick={undo}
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
                  aria-disabled={save.isPending || undefined}
                  onClick={clear}
                >
                  <Eraser aria-hidden="true" />
                  Clear
                </Button>
              )
            )}
          </HStack>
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
