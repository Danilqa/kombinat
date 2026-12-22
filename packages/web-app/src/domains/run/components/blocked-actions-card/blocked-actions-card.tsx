import { useId, useState } from 'react';
import { Button, Callout } from 'design-system';
import { Box, Text, HStack } from 'design-system/primitives';
import { listBlockedRules } from 'domains/run/blocked-actions';
import { checkCanContinueRun } from 'domains/run/messages';
import { checkIsRunActive } from 'domains/run/status';
import type { RunRecord } from 'domains/run/types';
import { useTransitionMutation } from '@web-app/hooks';
import { useAllowBlockedActions } from '../../queries';
import { AllowRulesNote } from './allow-rules-note';
import { BlockedActionRow } from './blocked-action-row';
import { BlockedActionsSummary } from './blocked-actions-summary';
import { CopyRulesButton } from './copy-rules-button';

const VISIBLE_ACTIONS = 5;

interface BlockedActionsCardProps {
  run: RunRecord;
  // The folder whose .claude/settings.json allows the rules, in the checkout for a worktree run.
  cwd: string | null;
  onAllowed: () => void;
}

export function BlockedActionsCard({ run, cwd, onAllowed }: BlockedActionsCardProps) {
  const titleId = useId();
  const [isExpanded, setIsExpanded] = useState(false);
  const actions = run.blockedActions;
  const rules = listBlockedRules(actions);
  const { mutate, isPending, isSuccess, error } = useTransitionMutation(
    useAllowBlockedActions(run.routine, run.id, onAllowed),
  );
  const isOne = actions.length === 1;
  const hasOneRule = rules.length === 1;
  const isRunActive = checkIsRunActive(run);
  // A reply that fails leaves the actions on the run, so the card offers to allow them again.
  const isContinuing = isPending || (isSuccess && isRunActive);
  const isBusy = isContinuing || isRunActive;
  const visible = isExpanded ? actions : actions.slice(0, VISIBLE_ACTIONS);
  const hiddenCount = actions.length - visible.length;

  function allow() {
    if (!isBusy) mutate();
  }

  return (
    <Callout.Root tone="warning" aria-labelledby={titleId} className="mb-6">
      <BlockedActionsSummary run={run} titleId={titleId} isOne={isOne} />
      <Box
        as="ul"
        divider="faint"
        radius="lg"
        borderSide="all"
        border="faint"
        className="mt-4 sm:ml-6"
      >
        {visible.map(action => (
          <BlockedActionRow key={`${action.tool}\n${action.preview}`} action={action} />
        ))}
      </Box>
      {hiddenCount > 0 && (
        <Button
          variant="tertiary"
          size="small"
          phoneSize="large"
          className="mt-2 sm:ml-6"
          onClick={() => setIsExpanded(true)}
        >
          Show {hiddenCount} more
        </Button>
      )}
      <HStack
        isWrapping
        align="center"
        justify="between"
        gapX="4"
        gapY="3"
        className="mt-4 sm:pl-6"
      >
        <HStack align="center" gap="2">
          {checkCanContinueRun(run) && (
            <Button
              variant="secondary"
              size="small"
              phoneSize="large"
              aria-disabled={isBusy || undefined}
              isPending={isContinuing}
              pendingLabel="Continuing…"
              onClick={allow}
            >
              Allow and continue
            </Button>
          )}
          <CopyRulesButton rules={rules} hasOneRule={hasOneRule} />
        </HStack>
        <AllowRulesNote cwd={cwd} worktree={run.worktree} isOne={isOne} hasOneRule={hasOneRule} />
      </HStack>
      {error && (
        <Text
          role="alert"
          as="p"
          variant="body-sm"
          tone="negative"
          className="mt-3 animate-in duration-md fade-in sm:pl-6"
        >
          {error.message}
        </Text>
      )}
    </Callout.Root>
  );
}
