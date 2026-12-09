import { useState } from 'react';
import { Box, HStack, Text } from 'design-system/primitives';
import type { WorktreeChanges } from 'domains/run/types';
import { getWorktreeChangesLabel } from 'domains/run/worktree';
import { formatCount } from 'utils/number-format';

const SHOWN_FILES = 5;

const countMoreFiles = (count: number) => formatCount(count, 'more file');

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

export function ChangedFiles({ changes }: ChangedFilesProps) {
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
