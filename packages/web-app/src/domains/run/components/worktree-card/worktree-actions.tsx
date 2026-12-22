import { Trash2 } from 'lucide-react';
import { Button, Icon } from 'design-system';
import { HStack } from 'design-system/primitives';
import type { RunWorktree } from 'domains/run/types';
import { CopyCommandButton } from './copy-command-button';

const quoteForShell = (value: string) => `'${value.replaceAll("'", `'\\''`)}'`;

interface WorktreeActionsProps {
  worktree: RunWorktree;
  isPresent: boolean;
  isRemoved: boolean;
  isActive: boolean;
  isPending: boolean;
  onRemove: () => void;
}

export function WorktreeActions({
  worktree,
  isPresent,
  isRemoved,
  isActive,
  isPending,
  onRemove,
}: WorktreeActionsProps) {
  return (
    <HStack isWrapping align="center" gap="2">
      {isPresent ? (
        <CopyCommandButton key="cd" label="Copy cd" command={`cd ${quoteForShell(worktree.cwd)}`} />
      ) : (
        <CopyCommandButton
          key="git-switch"
          label="Copy git switch"
          command={`git switch ${worktree.branch}`}
        />
      )}
      {!isActive && (
        <Button
          variant="tertiary"
          size="small"
          phoneSize="large"
          disabled={isRemoved}
          aria-disabled={isPending || undefined}
          isPending={isPending}
          pendingLabel="Removing…"
          onClick={onRemove}
        >
          <Icon icon={Trash2} size="sm" />
          {isRemoved ? 'Worktree removed' : 'Remove worktree'}
        </Button>
      )}
    </HStack>
  );
}
