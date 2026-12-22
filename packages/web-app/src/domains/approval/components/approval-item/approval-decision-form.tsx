import { useId, useRef, useState } from 'react';
import type { SyntheticEvent } from 'react';
import { Textarea, cn } from 'design-system';
import { Box, Text, VStack } from 'design-system/primitives';
import type { Approval, ApprovalDecision } from 'domains/approval/types';
import { checkCanContinueRun } from 'domains/run/messages';
import { ApprovalDecisionButtons } from './approval-decision-buttons';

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
      <ApprovalDecisionButtons
        title={title}
        isNextRoutineEnabled={isNextRoutineEnabled}
        hasNote={hasNote}
        canAskChanges={canAskChanges}
        pendingDecision={pendingDecision}
        askHintId={askHintId}
        offNoteId={offNoteId}
        onAskChanges={askChanges}
        onDecide={onDecide}
      />
      {!isNextRoutineEnabled && (
        <Text id={offNoteId} as="p" variant="body-sm" tone="muted">
          {approval.nextRoutine} is off. Turn it on to approve.
        </Text>
      )}
    </VStack>
  );
}
