import { Check, Copy, FolderGit2, GitBranch, Loader, Trash2 } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { isMatching, match } from 'ts-pattern';

import { Button, Callout, Icon } from 'design-system';
import { Box, HStack, Text } from 'design-system/primitives';
import { checkIsRunActive } from 'domains/run/status';
import type { RunRecord, RunWorktree, WorktreeChanges } from 'domains/run/types';
import { getWorktreeChangesLabel } from 'domains/run/worktree';
import { useRemoveRunWorktree } from '../queries';

const COPIED_MS = 1500;
const SHOWN_FILES = 5;

const quoteForShell = (value: string) => `'${value.replaceAll("'", `'\\''`)}'`;
const countMoreFiles = (count: number) => `${count} more ${count === 1 ? 'file' : 'files'}`;

interface LineCountsProps {
  added: number | null;
  removed: number | null;
}

function LineCounts({ added, removed }: LineCountsProps) {
  if (added === null || removed === null) return null;
  return (
    <HStack as="span" font="mono" variant="caption" isNumeric gap="1.5" className="shrink-0">
      <Text tone="positive">+{added}</Text>
      <Text tone="negative">&minus;{removed}</Text>
    </HStack>
  );
}

interface ChangedFilesProps {
  changes: WorktreeChanges;
}

function ChangedFiles({ changes }: ChangedFilesProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const shown = isExpanded ? changes.files : changes.files.slice(0, SHOWN_FILES);
  const hiddenCount = changes.files.length - shown.length;
  const unlistedCount = changes.fileCount - changes.files.length;

  return (
    <Box radius="lg" borderSide="all" border="faint" className="mt-3 overflow-hidden sm:ml-6">
      {shown.length > 0 && (
        <Box aria-label="Changed files" as="ul" divider="faint">
          {shown.map(file => (
            <HStack key={file.path} as="li" align="baseline" gap="3" className="px-3 py-2">
              <Text
                font="mono"
                variant="caption"
                tone="secondary"
                className="min-w-0 flex-1 wrap-anywhere"
              >
                {file.path}
              </Text>
              <LineCounts added={file.added} removed={file.removed} />
            </HStack>
          ))}
        </Box>
      )}
      {hiddenCount > 0 && (
        <Box
          as="button"
          type="button"
          borderSide="top"
          border="faint"
          variant="caption"
          tone="muted"
          hoverSurface="hover"
          hoverTone="fg"
          className="w-full cursor-pointer px-3 py-2 text-left transition-colors"
          onClick={() => setIsExpanded(true)}
        >
          Show {countMoreFiles(hiddenCount)}
        </Box>
      )}
      {hiddenCount === 0 && unlistedCount > 0 && (
        <Box
          as="p"
          borderSide="top"
          border="faint"
          variant="caption"
          tone="muted"
          className="px-3 py-2"
        >
          {countMoreFiles(unlistedCount)} not listed
        </Box>
      )}
      <HStack
        as="p"
        align="baseline"
        gap="3"
        variant="caption"
        tone="muted"
        borderSide={shown.length > 0 ? 'top' : undefined}
        border={shown.length > 0 ? 'faint' : undefined}
        className="px-3 py-2"
      >
        <Text className="min-w-0 flex-1">{getWorktreeChangesLabel(changes)}</Text>
        {changes.added + changes.removed > 0 && (
          <LineCounts added={changes.added} removed={changes.removed} />
        )}
      </HStack>
    </Box>
  );
}

interface CopyCommandButtonProps {
  label: string;
  command: string;
}

function CopyCommandButton({ label, command }: CopyCommandButtonProps) {
  const [isCopied, setIsCopied] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    if (!isCopied) return;
    const timeout = setTimeout(() => setIsCopied(false), COPIED_MS);
    return () => clearTimeout(timeout);
  }, [isCopied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(command);
      setHasFailed(false);
      setIsCopied(true);
    } catch {
      setHasFailed(true);
    }
  }

  return (
    <>
      <Button
        variant="secondary"
        size="small"
        phoneSize="large"
        title={command}
        onClick={() => void copy()}
      >
        {isCopied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        {label}
      </Button>
      <Text role="status" className="sr-only">
        {isCopied ? 'Copied' : ''}
      </Text>
      {hasFailed && (
        <Text role="alert" as="p" variant="body-sm" tone="negative" className="basis-full">
          Couldn&rsquo;t copy. Copy it yourself:{' '}
          <Text as="code" font="mono" className="wrap-anywhere select-all">
            {command}
          </Text>
        </Text>
      )}
    </>
  );
}

interface WorktreeCardProps {
  run: RunRecord;
  worktree: RunWorktree;
}

export function WorktreeCard({ run, worktree }: WorktreeCardProps) {
  const titleId = useId();
  const { mutate, isPending, error } = useRemoveRunWorktree(run.routine, run.id);
  // isPending updates after a render, so a double click would send the request twice.
  const isRemovingRef = useRef(false);
  const isActive = checkIsRunActive(run);
  const { state, changes } = worktree;
  const isPresent = isMatching('present', state);
  const isRemoved = isMatching('removed', state);
  const isDiscarded = isMatching('discarded', state);

  function remove() {
    if (isRemovingRef.current) return;
    isRemovingRef.current = true;
    mutate(undefined, {
      onSettled: () => {
        isRemovingRef.current = false;
      },
    });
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
          <HStack isWrapping align="center" gap="2">
            {isPresent ? (
              <CopyCommandButton
                key="cd"
                label="Copy cd"
                command={`cd ${quoteForShell(worktree.cwd)}`}
              />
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
                onClick={remove}
              >
                {isPending ? <Icon icon={Loader} spin="regular" /> : <Trash2 aria-hidden="true" />}
                {match({ isPending, isRemoved })
                  .with({ isPending: true }, () => 'Removing…')
                  .with({ isRemoved: true }, () => 'Worktree removed')
                  .otherwise(() => 'Remove worktree')}
              </Button>
            )}
          </HStack>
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
