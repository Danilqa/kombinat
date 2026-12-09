import { Check, Copy, Loader, ShieldAlert } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { isMatching } from 'ts-pattern';

import { Button, Callout, Icon } from 'design-system';
import { Box, Text, HStack, VStack } from 'design-system/primitives';
import { getAgentLabel } from 'domains/agent/utils';
import { listBlockedRules } from 'domains/run/blocked-actions';
import { checkCanContinueRun } from 'domains/run/messages';
import { checkIsRunActive } from 'domains/run/status';
import type { BlockedAction, RunRecord } from 'domains/run/types';
import { getWorktreeBaseStep } from 'domains/run/worktree';
import { useAllowBlockedActions } from '../queries';

const COPIED_MS = 1500;
const VISIBLE_ACTIONS = 5;

function useCopyText(text: string): [boolean, () => void] {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return;
    const timeout = setTimeout(() => setIsCopied(false), COPIED_MS);
    return () => clearTimeout(timeout);
  }, [isCopied]);

  function copy() {
    navigator.clipboard.writeText(text).then(
      () => setIsCopied(true),
      () => undefined,
    );
  }

  return [isCopied, copy];
}

interface AllowRuleProps {
  rule: string;
}

function AllowRule({ rule }: AllowRuleProps) {
  const [isCopied, copy] = useCopyText(rule);
  return (
    <HStack as="span" align="center" gap="0.5" className="max-w-full min-w-0">
      <Box
        as="code"
        radius="md"
        surface="warning-soft"
        font="mono"
        variant="caption"
        tone="warning"
        className="min-w-0 px-1.5 py-0.5 break-all"
      >
        {rule}
      </Box>
      <Button
        variant="tertiary"
        size="icon-small"
        phoneSize="large"
        className="shrink-0"
        aria-label={isCopied ? 'Copied' : `Copy the rule ${rule}`}
        title="Copy rule"
        onClick={copy}
      >
        {isCopied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      </Button>
    </HStack>
  );
}

interface BlockedActionRowProps {
  action: BlockedAction;
}

function BlockedActionRow({ action }: BlockedActionRowProps) {
  return (
    <VStack as="li" gap="1.5" className="py-2.5 pr-1.5 pl-3 sm:flex-row sm:items-center sm:gap-4">
      <Box className="min-w-0 flex-1">
        <Text as="p" variant="caption" tone="muted">
          {action.tool}
        </Text>
        <Text
          as="p"
          font="mono"
          variant="body-sm"
          tone="fg"
          className="line-clamp-2 break-all"
          title={action.preview}
        >
          {action.preview}
        </Text>
      </Box>
      <HStack
        isWrapping
        align="center"
        gapX="2"
        gapY="1"
        className="min-w-0 sm:max-w-1/2 sm:justify-end"
      >
        {action.rules.map(rule => (
          <AllowRule key={rule} rule={rule} />
        ))}
      </HStack>
    </VStack>
  );
}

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
  const [isCopied, copyAll] = useCopyText(rules.map(rule => `"${rule}"`).join(',\n'));
  const { mutate, isPending, isSuccess, error } = useAllowBlockedActions(
    run.routine,
    run.id,
    onAllowed,
  );
  const isOne = actions.length === 1;
  const hasOneRule = rules.length === 1;
  const isRunActive = checkIsRunActive(run);
  // A reply that fails leaves the actions on the run, so the card offers to allow them again.
  const isContinuing = isPending || (isSuccess && isRunActive);
  const isBusy = isContinuing || isRunActive;
  const visible = isExpanded ? actions : actions.slice(0, VISIBLE_ACTIONS);
  const hiddenCount = actions.length - visible.length;
  const settingsPath = cwd === null ? '.claude/settings.json' : `${cwd}/.claude/settings.json`;
  const baseStep = run.worktree === null ? null : getWorktreeBaseStep(run.worktree);

  function allow() {
    if (!isBusy) mutate();
  }

  return (
    <Callout.Root tone="warning" aria-labelledby={titleId} className="mb-6">
      <Callout.Title id={titleId} icon={ShieldAlert} iconTone="warning">
        {isOne ? '1 action was blocked' : `${actions.length} actions were blocked`}
      </Callout.Title>
      <Callout.Description>
        Nobody was there to approve {isOne ? 'it' : 'them'}, and {getAgentLabel(run.agent)} went on
        without {isOne ? 'it' : 'them'}.
        {isMatching('succeeded', run.status) && ' The run still counts as succeeded.'}
      </Callout.Description>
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
              onClick={allow}
            >
              {isContinuing && <Icon icon={Loader} size="sm" spin="regular" />}
              {isContinuing ? 'Continuing…' : 'Allow and continue'}
            </Button>
          )}
          <Button variant="tertiary" size="small" phoneSize="large" onClick={copyAll}>
            {isCopied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
            {isCopied ? 'Copied' : hasOneRule ? 'Copy the rule' : 'Copy all rules'}
          </Button>
        </HStack>
        <Text as="p" variant="caption" tone="muted">
          To allow {isOne ? 'it' : 'them'} in every run, add {hasOneRule ? 'the rule' : 'the rules'}{' '}
          to{' '}
          <Text as="code" font="mono" tone="secondary">
            permissions.allow
          </Text>{' '}
          in{' '}
          <Text as="code" font="mono" tone="secondary" className="break-all">
            {settingsPath}
          </Text>
          {baseStep !== null &&
            (baseStep.branch === null ? (
              " and commit the change. Each run's worktree starts from the checkout's current commit."
            ) : (
              <>
                {' '}
                and {baseStep.verb} the change to{' '}
                <Text as="code" font="mono" tone="secondary" className="break-all">
                  {baseStep.branch}
                </Text>
                . Each run's worktree starts from there.
              </>
            ))}
        </Text>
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
