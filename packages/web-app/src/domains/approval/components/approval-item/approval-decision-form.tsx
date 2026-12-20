import { useId, useRef, useState } from 'react';
import type { SyntheticEvent } from 'react';
import { isMatching } from 'ts-pattern';
import { Button, Textarea, cn } from 'design-system';
import { Box, HStack, Text, VStack } from 'design-system/primitives';
import type { Approval, ApprovalDecision } from 'domains/approval/types';
import { checkCanContinueRun } from 'domains/run/messages';

interface ApprovalDecisionFormProps {
  approval: Approval;
  title: string;
  isNextRoutineEnabled: boolean;
  note: string;
  pendingDecision: ApprovalDecision | null;
  onNoteChange: (note: string) => void;
  onDecide: (decision: ApprovalDecision) => void;
}

export function ApprovalDecisionForm({
  approval,
  title,
  isNextRoutineEnabled,
  note,
  pendingDecision,
  onNoteChange,
  onDecide,
}: ApprovalDecisionFormProps) {
  const id = useId();
  const askHintId = useId();
  const offNoteId = useId();
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const [isAskHintShown, setIsAskHintShown] = useState(false);
  const hasNote = note.trim() !== '';
  const isPending = pendingDecision !== null;
  const canAskChanges = approval.run !== null && checkCanContinueRun(approval.run);
  const isAskHintVisible = isAskHintShown && !hasNote;

  function askChanges() {
    if (hasNote) {
      onDecide('ask_changes');
      return;
    }
    setIsAskHintShown(true);
    noteRef.current?.focus();
  }

  function approve(event: SyntheticEvent) {
    event.preventDefault();
    if (isNextRoutineEnabled) onDecide('approve');
  }

  return (
    <VStack as="form" onSubmit={approve} gap="2">
      <Box
        radius="lg"
        borderSide="all"
        border="default"
        surface="surface"
        focusWithinBorder="strong"
        className="transition-colors"
      >
        <Text as="label" htmlFor={id} className="sr-only">
          Note for {approval.nextRoutine} about “{title}”
        </Text>
        <Textarea
          ref={noteRef}
          id={id}
          rows={2}
          value={note}
          placeholder={`Add a note for ${approval.nextRoutine}, or say what to change`}
          aria-describedby={isAskHintVisible ? askHintId : undefined}
          onChange={event => onNoteChange(event.target.value)}
          className="block field-sizing-content max-h-48 min-h-16 w-full resize-none px-3 py-2"
        />
      </Box>
      {canAskChanges && !hasNote && (
        <Text
          id={askHintId}
          as="p"
          variant="body-sm"
          tone="warning"
          className={cn(!isAskHintVisible && 'sr-only')}
        >
          Write what to change first
        </Text>
      )}
      <HStack isWrapping align="center" gapX="1.5" gapY="2">
        <Button
          type="submit"
          size="small"
          phoneSize="large"
          aria-disabled={isPending || !isNextRoutineEnabled || undefined}
          aria-describedby={isNextRoutineEnabled ? undefined : offNoteId}
          isPending={isMatching('approve', pendingDecision)}
          isSpinnerOnly
          pendingLabel={
            <>
              Approving…<Text className="sr-only"> “{title}”</Text>
            </>
          }
        >
          Approve<Text className="sr-only"> “{title}”</Text>
        </Button>
        {canAskChanges && (
          <Button
            type="button"
            variant="secondary"
            size="small"
            phoneSize="large"
            aria-disabled={isPending || !hasNote || undefined}
            aria-describedby={hasNote ? undefined : askHintId}
            isPending={isMatching('ask_changes', pendingDecision)}
            isSpinnerOnly
            pendingLabel={
              <>
                Asking…<Text className="sr-only"> for changes to “{title}”</Text>
              </>
            }
            onClick={askChanges}
          >
            Ask for changes<Text className="sr-only"> to “{title}”</Text>
          </Button>
        )}
        <Button
          type="button"
          variant="tertiary"
          size="small"
          phoneSize="large"
          aria-disabled={isPending || undefined}
          isPending={isMatching('decline', pendingDecision)}
          isSpinnerOnly
          pendingLabel={
            <>
              Declining…<Text className="sr-only"> “{title}”</Text>
            </>
          }
          onClick={() => onDecide('decline')}
        >
          Decline<Text className="sr-only"> “{title}”</Text>
        </Button>
      </HStack>
      {!isNextRoutineEnabled && (
        <Text id={offNoteId} as="p" variant="body-sm" tone="muted">
          {approval.nextRoutine} is off. Turn it on to approve.
        </Text>
      )}
    </VStack>
  );
}
