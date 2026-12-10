import type { KeyboardEvent, Ref, SubmitEvent } from 'react';
import { Loader } from 'lucide-react';
import { Button, Icon, PromptEditor } from 'design-system';
import { HStack, Text, Box } from 'design-system/primitives';
import { MEMORY_MAX_LENGTH } from 'domains/routine/constants';
import type { RoutineName } from 'domains/routine/ids';
import type { RoutineMemory } from 'domains/routine/types';
import type { RunId } from 'domains/run/ids';
import { MemoryStatusLine } from './memory-status-line';

const FORM_ID = 'memory-notes';

interface MemoryEditorProps {
  routine: RoutineName;
  memory: RoutineMemory;
  lastRunId: RunId | null;
  isRunning: boolean;
  draft: string;
  isTooLong: boolean;
  isPending: boolean;
  error: Error | null;
  notesFieldRef: Ref<HTMLTextAreaElement>;
  onDraftChange: (draft: string) => void;
  onSubmit: (event: SubmitEvent) => void;
  onKeyDown: (event: KeyboardEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}

export function MemoryEditor({
  routine,
  memory,
  lastRunId,
  isRunning,
  draft,
  isTooLong,
  isPending,
  error,
  notesFieldRef,
  onDraftChange,
  onSubmit,
  onKeyDown,
  onCancel,
}: MemoryEditorProps) {
  return (
    <Box id={FORM_ID} onSubmit={onSubmit} onKeyDown={onKeyDown} as="form" className="space-y-3">
      <PromptEditor
        ref={notesFieldRef}
        value={draft}
        onChange={onDraftChange}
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
                error={error}
              />
            </Text>
            <HStack align="center" gap="2" className="ml-auto shrink-0">
              <Button
                type="button"
                variant="tertiary"
                size="small"
                phoneSize="large"
                onClick={onCancel}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                form={FORM_ID}
                size="small"
                phoneSize="large"
                aria-disabled={isPending || isTooLong || undefined}
              >
                {isPending && <Icon icon={Loader} size="sm" spin="regular" />}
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
