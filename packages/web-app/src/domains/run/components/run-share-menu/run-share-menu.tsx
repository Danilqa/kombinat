import { Copy, FileText, Share2 } from 'lucide-react';
import { useRef, type Ref } from 'react';
import { match } from 'ts-pattern';

import {
  Button,
  DropdownMenu,
  Tooltip,
  useCopyToClipboard,
  type CopyState,
  Icon,
} from 'design-system';
import { Text } from 'design-system/primitives';
import { buildRunResultExport } from 'domains/run/export';
import { getHiddenSecretsLabel } from 'domains/run/secrets';
import type { RunRecord } from 'domains/run/types';

const NOTE_MS = 2500;

interface CopyNote {
  text: string;
  isError: boolean;
}

function getCopiedText(run: RunRecord): string {
  const hiddenSecrets = buildRunResultExport(run)?.hiddenSecrets ?? [];
  return hiddenSecrets.length === 0
    ? 'Copied the result'
    : `Copied the result. ${getHiddenSecretsLabel(hiddenSecrets)}`;
}

function getCopyNote(run: RunRecord, copyState: CopyState): CopyNote | null {
  return match(copyState)
    .with('idle', () => null)
    .with('copied', () => ({ text: getCopiedText(run), isError: false }))
    .with('failed', () => ({
      text: 'Couldn’t copy. Export the whole run to download it.',
      isError: true,
    }))
    .exhaustive();
}

interface RunShareMenuProps {
  run: RunRecord;
  onExport: () => void;
  ref?: Ref<HTMLButtonElement>;
}

export function RunShareMenu({ run, onExport, ref }: RunShareMenuProps) {
  const { state, copy, reset } = useCopyToClipboard({ copiedMs: NOTE_MS, failedMs: NOTE_MS });
  // The menu holds focus until it has closed. The panel opens after that, to take it.
  const isExportingRef = useRef(false);
  const hasResult = run.resultText !== null;
  const note = getCopyNote(run, state);

  function copyResult() {
    const result = buildRunResultExport(run);
    if (result !== null) copy(result.markdown);
  }

  return (
    <Tooltip.Root
      open={note !== null}
      onOpenChange={isOpen => {
        if (!isOpen) reset();
      }}
    >
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <Tooltip.Trigger asChild>
            <Button ref={ref} variant="secondary" size="small" tapArea="around">
              <Icon icon={Share2} size="sm" />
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
            <DropdownMenu.Item onSelect={copyResult}>
              <Icon icon={Copy} size="sm" />
              Copy result as Markdown
            </DropdownMenu.Item>
          )}
          <DropdownMenu.Item
            onSelect={() => {
              isExportingRef.current = true;
              reset();
            }}
          >
            <Icon icon={FileText} size="sm" />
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
