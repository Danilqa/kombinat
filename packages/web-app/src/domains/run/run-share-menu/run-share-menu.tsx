import { Copy, FileText, Share2 } from 'lucide-react';
import { useEffect, useRef, useState, type Ref } from 'react';

import { Button, DropdownMenu, Tooltip } from 'design-system';
import { Text } from 'design-system/primitives';
import { buildRunResultExport, getHiddenSecretsLabel } from 'domains/run/export';
import type { RunRecord } from 'domains/run/types';

const NOTE_MS = 2500;

interface CopyNote {
  text: string;
  isError: boolean;
}

interface RunShareMenuProps {
  run: RunRecord;
  onExport: () => void;
  ref?: Ref<HTMLButtonElement>;
}

export function RunShareMenu({ run, onExport, ref }: RunShareMenuProps) {
  const [note, setNote] = useState<CopyNote | null>(null);
  // The menu holds focus until it has closed. The panel opens after that, to take it.
  const isExportingRef = useRef(false);
  const hasResult = run.resultText !== null;

  useEffect(() => {
    if (note === null) return;
    const timeout = setTimeout(() => setNote(null), NOTE_MS);
    return () => clearTimeout(timeout);
  }, [note]);

  async function copyResult() {
    const result = buildRunResultExport(run);
    if (result === null) return;
    const text =
      result.hiddenSecrets.length === 0
        ? 'Copied the result'
        : `Copied the result. ${getHiddenSecretsLabel(result.hiddenSecrets)}`;
    try {
      await navigator.clipboard.writeText(result.markdown);
      setNote({ text, isError: false });
    } catch {
      setNote({ text: 'Couldn’t copy. Export the whole run to download it.', isError: true });
    }
  }

  return (
    <Tooltip.Root
      open={note !== null}
      onOpenChange={isOpen => {
        if (!isOpen) setNote(null);
      }}
    >
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <Tooltip.Trigger asChild>
            <Button ref={ref} variant="secondary" size="small" tapArea="around">
              <Share2 aria-hidden="true" />
              Share
            </Button>
          </Tooltip.Trigger>
        </DropdownMenu.Trigger>
        <DropdownMenu.Content
          className="w-60"
          onCloseAutoFocus={event => {
            if (!isExportingRef.current) return;
            isExportingRef.current = false;
            event.preventDefault();
            onExport();
          }}
        >
          {hasResult && (
            <DropdownMenu.Item onSelect={() => void copyResult()}>
              <Copy aria-hidden="true" />
              Copy result as Markdown
            </DropdownMenu.Item>
          )}
          <DropdownMenu.Item
            onSelect={() => {
              isExportingRef.current = true;
              setNote(null);
            }}
          >
            <FileText aria-hidden="true" />
            Export the whole run…
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Root>
      <Tooltip.Content
        collisionPadding={8}
        tone={note?.isError ? 'negative' : 'default'}
        className="max-w-64"
      >
        {note?.text}
      </Tooltip.Content>
      <Text role="status" className="sr-only">
        {note?.text}
      </Text>
    </Tooltip.Root>
  );
}
