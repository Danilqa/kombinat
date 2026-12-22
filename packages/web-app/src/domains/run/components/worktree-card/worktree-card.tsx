import { FolderGit2, GitBranch } from 'lucide-react';
import { useId } from 'react';
import { isMatching, match } from 'ts-pattern';
import { Callout, Icon } from 'design-system';
import { Box, HStack, Text } from 'design-system/primitives';
import { checkIsRunActive } from 'domains/run/status';
import type { RunRecord, RunWorktree } from 'domains/run/types';
import { useTransitionMutation } from '@web-app/hooks';
import { useRemoveRunWorktree } from '../../queries';
import { ChangedFiles } from './changed-files';
import { WorktreeActions } from './worktree-actions';

interface WorktreeCardProps {
  run: RunRecord;
  worktree: RunWorktree;
}

export function WorktreeCard({ run, worktree }: WorktreeCardProps) {
  const titleId = useId();
  const { mutate, isPending, error } = useTransitionMutation(
    useRemoveRunWorktree(run.routine, run.id),
  );
  const isActive = checkIsRunActive(run);
  const { state, changes } = worktree;
  const isPresent = isMatching('present', state);
  const isRemoved = isMatching('removed', state);
  const isDiscarded = isMatching('discarded', state);

  function remove() {
    mutate();
  }

  return (
    <Callout.Root aria-labelledby={titleId} className="mb-6">
      <Callout.Title id={titleId} icon={FolderGit2} iconTone="info">
        {isActive ? 'Working in its own worktree' : 'Ran in its own worktree'}
      </Callout.Title>
      <Callout.Description>
        Your checkout in{' '}
        <Text as="code" font="mono" tone="secondary" className="wrap-anywhere">
          {worktree.checkout}
        </Text>{' '}
        {isActive
          ? 'stays as it is. The agent works on its own branch:'
          : 'stayed as it was. The agent worked on its own branch:'}
      </Callout.Description>
      <HStack variant="body-sm" align="start" gap="2" className="mt-3 sm:pl-6">
        <Icon icon={GitBranch} size="sm" isLineAligned tone="muted" className="shrink-0" />
        <Box className="min-w-0">
          <Text as="p" font="mono" variant="body-sm" tone="fg" className="wrap-anywhere">
            {worktree.branch}
            <Text font="sans" tone="muted">
              {' '}
              from {worktree.base}
            </Text>
          </Text>
          <Text
            as="p"
            variant="caption"
            tone="muted"
            font={isPresent ? 'mono' : undefined}
            className="mt-0.5 wrap-anywhere"
          >
            {match(state)
              .with('present', () => worktree.path)
              .with('removed', () => 'Worktree removed. The branch stays.')
              .with(
                'discarded',
                () => 'Nothing changed. Kombinat removed the worktree and its branch.',
              )
              .exhaustive()}
          </Text>
        </Box>
      </HStack>
      {changes !== null && !isDiscarded && <ChangedFiles changes={changes} />}
      <HStack
        isWrapping
        align="center"
        justify="between"
        gapX="4"
        gapY="3"
        className="mt-4 sm:pl-6"
      >
        {!isDiscarded && (
          <WorktreeActions
            worktree={worktree}
            isPresent={isPresent}
            isRemoved={isRemoved}
            isActive={isActive}
            isPending={isPending}
            onRemove={remove}
          />
        )}
        <Text as="p" variant="caption" tone="muted">
          <Text as="code" font="mono" tone="secondary">
            worktree: true
          </Text>{' '}
          in the routine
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
