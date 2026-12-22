import { Text } from 'design-system/primitives';
import type { RunWorktree } from 'domains/run/types';
import { getWorktreeBaseStep } from 'domains/run/worktree';

interface AllowRulesNoteProps {
  cwd: string | null;
  worktree: RunWorktree | null;
  isOne: boolean;
  hasOneRule: boolean;
}

export function AllowRulesNote({ cwd, worktree, isOne, hasOneRule }: AllowRulesNoteProps) {
  const settingsPath = cwd === null ? '.claude/settings.json' : `${cwd}/.claude/settings.json`;
  const baseStep = worktree === null ? null : getWorktreeBaseStep(worktree);
  return (
    <Text as="p" variant="caption" tone="muted">
      To allow {isOne ? 'it' : 'them'} in every run, add {hasOneRule ? 'the rule' : 'the rules'} to{' '}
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
  );
}
