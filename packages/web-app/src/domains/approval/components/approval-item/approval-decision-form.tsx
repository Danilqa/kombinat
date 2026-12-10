import { Loader } from 'lucide-react';
import { useId, useState } from 'react';
import type { SyntheticEvent } from 'react';
import { isMatching } from 'ts-pattern';
import { Button, Icon, InlineError, Textarea } from 'design-system';
import { Box, HStack, Text, VStack } from 'design-system/primitives';
import type { Approval, ApprovalDecision } from 'domains/approval/types';
import { checkCanContinueRun } from 'domains/run/messages';
import { useDecideApproval } from '../../queries';

interface ApprovalDecisionFormProps {
  approval: Approval;
  isNextRoutineEnabled: boolean;
}

export function ApprovalDecisionForm({
  approval,
  isNextRoutineEnabled,
}: ApprovalDecisionFormProps) {
  const id = useId();
  const askHintId = useId();
  const offNoteId = useId();
  const [note, setNote] = useState('');
  const { mutate, isPending, error, variables } = useDecideApproval(() => setNote(''));
  const hasNote = note.trim() !== '';
  const canAskChanges = approval.run !== null && checkCanContinueRun(approval.run);
  const pendingDecision = isPending ? variables.decision : null;

  function decide(decision: ApprovalDecision) {
    if (isPending) return;
    if (isMatching('ask_changes', decision) && !hasNote) return;
    if (isMatching('approve', decision) && !isNextRoutineEnabled) return;
    mutate({ id: approval.id, decision, note });
  }

  function approve(event: SyntheticEvent) {
    event.preventDefault();
    decide('approve');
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
          Note for {approval.nextRoutine}
        </Text>
        <Textarea
          id={id}
          rows={2}
          value={note}
          placeholder={`Add a note for ${approval.nextRoutine}, or say what to change`}
          onChange={event => setNote(event.target.value)}
          className="block w-full resize-none px-3 py-2"
        />
      </Box>
      <HStack isWrapping align="center" gapX="1.5" gapY="2">
        <Button
          type="submit"
          size="small"
          phoneSize="large"
          aria-disabled={isPending || !isNextRoutineEnabled || undefined}
          aria-describedby={isNextRoutineEnabled ? undefined : offNoteId}
        >
          {isMatching('approve', pendingDecision) && (
            <Icon icon={Loader} size="sm" spin="regular" />
          )}
          Approve
        </Button>
        {canAskChanges && (
          <Button
            type="button"
            variant="secondary"
            size="small"
            phoneSize="large"
            aria-disabled={isPending || !hasNote || undefined}
            aria-describedby={hasNote ? undefined : askHintId}
            onClick={() => decide('ask_changes')}
          >
            {isMatching('ask_changes', pendingDecision) && (
              <Icon icon={Loader} size="sm" spin="regular" />
            )}
            Ask for changes
          </Button>
        )}
        {canAskChanges && !hasNote && (
          <Text id={askHintId} className="sr-only">
            Write a note first to ask for changes
          </Text>
        )}
        <Button
          type="button"
          variant="tertiary"
          size="small"
          phoneSize="large"
          aria-disabled={isPending || undefined}
          onClick={() => decide('decline')}
        >
          {isMatching('decline', pendingDecision) && (
            <Icon icon={Loader} size="sm" spin="regular" />
          )}
          Decline
        </Button>
        {error && (
          <Box className="min-w-0 pl-1">
            <InlineError message={error.message} />
          </Box>
        )}
      </HStack>
      {!isNextRoutineEnabled && (
        <Text id={offNoteId} as="p" variant="body-sm" tone="muted">
          {approval.nextRoutine} is off. Turn it on to approve.
        </Text>
      )}
    </VStack>
  );
}
