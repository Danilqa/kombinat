import { isMatching } from 'ts-pattern';
import { Button } from 'design-system';
import { HStack, Text } from 'design-system/primitives';
import type { ApprovalDecision } from 'domains/approval/types';

interface ApprovalDecisionButtonsProps {
  title: string;
  isNextRoutineEnabled: boolean;
  hasNote: boolean;
  canAskChanges: boolean;
  pendingDecision: ApprovalDecision | null;
  askHintId: string;
  offNoteId: string;
  onAskChanges: () => void;
  onDecide: (decision: ApprovalDecision) => void;
}

export function ApprovalDecisionButtons({
  title,
  isNextRoutineEnabled,
  hasNote,
  canAskChanges,
  pendingDecision,
  askHintId,
  offNoteId,
  onAskChanges,
  onDecide,
}: ApprovalDecisionButtonsProps) {
  const isPending = pendingDecision !== null;
  return (
    <HStack isWrapping align="center" gapX="1.5" gapY="2">
      <Button
        type="submit"
        size="small"
        phoneSize="large"
        aria-disabled={isPending || !isNextRoutineEnabled || undefined}
        aria-describedby={isNextRoutineEnabled ? undefined : offNoteId}
        isPending={isMatching('approve', pendingDecision)}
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
          pendingLabel={
            <>
              Asking…<Text className="sr-only"> for changes to “{title}”</Text>
            </>
          }
          onClick={onAskChanges}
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
  );
}
