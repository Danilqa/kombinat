import { Check, Copy, Download, FileCode, Loader, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { useEffect, useId, useState, type KeyboardEvent, type Ref } from 'react';
import { isMatching } from 'ts-pattern';

import { Button, CodeBlock, Icon } from 'design-system';
import { Box, HStack, Text, Grid } from 'design-system/primitives';
import { buildRunExport, getHiddenSecretsLabel, getRunExportFileName } from 'domains/run/export';
import type { RunWithTranscript } from 'domains/run/types';
import { MINUTE_MS } from 'utils/date-time';
import { buildRunHtml } from './run-html';

const COPIED_MS = 1500;
// The whole file of a long run is megabytes, more than a preview needs and slow to lay out.
const PREVIEW_LENGTH = 20_000;

type CopyState = 'idle' | 'copied' | 'failed';

function downloadFile(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // Safari starts the download after the click returns. The URL has to outlive it.
  setTimeout(() => URL.revokeObjectURL(url), MINUTE_MS);
}

interface IncludeToggleProps {
  label: string;
  isOn: boolean;
  onToggle: () => void;
}

function IncludeToggle({ label, isOn, onToggle }: IncludeToggleProps) {
  return (
    <Button
      variant="secondary"
      size="small"
      aria-pressed={isOn}
      phoneSize="large"
      onClick={onToggle}
    >
      {isOn && <Check aria-hidden="true" />}
      {label}
    </Button>
  );
}

interface RunSharePanelProps extends RunWithTranscript {
  onClose: () => void;
  ref?: Ref<HTMLElement>;
}

export function RunSharePanel({ run, transcript, onClose, ref }: RunSharePanelProps) {
  const titleId = useId();
  const [hasToolCalls, setHasToolCalls] = useState(true);
  const [hasTokens, setHasTokens] = useState(true);
  const [copyState, setCopyState] = useState<CopyState>('idle');
  const [isBuildingHtml, setIsBuildingHtml] = useState(false);
  const { markdown, sections, hiddenSecrets } = buildRunExport(
    { run, transcript },
    { hasToolCalls, hasTokens },
  );
  const isPreviewCut = markdown.length > PREVIEW_LENGTH;
  const preview = isPreviewCut ? `${markdown.slice(0, PREVIEW_LENGTH)}…` : markdown;
  const hiddenSecretsLabel = getHiddenSecretsLabel(hiddenSecrets);
  const isCopied = isMatching('copied', copyState);
  const hasHiddenSecrets = hiddenSecrets.length > 0;

  useEffect(() => {
    if (!isMatching('copied', copyState)) return;
    const timeout = setTimeout(() => setCopyState('idle'), COPIED_MS);
    return () => clearTimeout(timeout);
  }, [copyState]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
  }

  async function downloadHtml() {
    if (isBuildingHtml) return;
    setIsBuildingHtml(true);
    await buildRunHtml(run, sections)
      .then(html =>
        downloadFile(getRunExportFileName(run, 'html'), html, 'text/html;charset=utf-8'),
      )
      .finally(() => setIsBuildingHtml(false));
  }

  function closeOnEscape(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    event.preventDefault();
    onClose();
  }

  return (
    <Box
      ref={ref}
      tabIndex={-1}
      aria-labelledby={titleId}
      onKeyDown={closeOnEscape}
      as="section"
      focusRing="no-outline"
      radius="xl"
      borderSide="all"
      border="default"
      surface="surface"
      className="mb-6 animate-in p-4 duration-md ease-out-quint fade-in slide-in-from-top-1 sm:p-5"
    >
      <HStack as="header" align="start" gap="3">
        <Box className="min-w-0 flex-1">
          <Text id={titleId} as="h2" variant="body" weight="medium" tone="fg">
            Share this run
          </Text>
          <Text as="p" variant="body-sm" tone="muted" className="mt-1">
            One file a teammate can read without your dashboard.
          </Text>
        </Box>
        <Button
          variant="tertiary"
          size="icon-small"
          phoneSize="large"
          className="-mt-1 -mr-1"
          aria-label="Close"
          onClick={onClose}
        >
          <Icon icon={X} size="md" />
        </Button>
      </HStack>
      <HStack role="group" aria-label="Include" isWrapping align="center" gap="2" className="mt-4">
        <Text aria-hidden="true" variant="body-sm" tone="muted" className="mr-1">
          Include
        </Text>
        <IncludeToggle
          label="Tool calls"
          isOn={hasToolCalls}
          onToggle={() => setHasToolCalls(isOn => !isOn)}
        />
        <IncludeToggle
          label="Tokens"
          isOn={hasTokens}
          onToggle={() => setHasTokens(isOn => !isOn)}
        />
      </HStack>
      <CodeBlock label="Markdown preview" className="mt-3 max-h-72">
        {preview}
      </CodeBlock>
      {isPreviewCut && (
        <Text as="p" variant="caption" tone="muted" className="mt-1.5">
          The preview shows the start. The file has the whole run.
        </Text>
      )}
      <HStack
        as="p"
        align="start"
        gap="1.5"
        variant="body-sm"
        tone={hasHiddenSecrets ? 'warning' : 'positive'}
        className="mt-3"
      >
        {hasHiddenSecrets ? (
          <Icon icon={ShieldAlert} size="sm" isLineAligned className="shrink-0" />
        ) : (
          <Icon icon={ShieldCheck} size="sm" isLineAligned className="shrink-0" />
        )}
        <Text className="min-w-0">{hiddenSecretsLabel}</Text>
      </HStack>
      <Grid gap="2" className="mt-4 grid-cols-2 sm:flex sm:items-center sm:justify-end">
        <Button
          variant="tertiary"
          size="small"
          phoneSize="large"
          aria-disabled={isBuildingHtml || undefined}
          onClick={() => void downloadHtml()}
        >
          {isBuildingHtml ? <Icon icon={Loader} spin="regular" /> : <FileCode aria-hidden="true" />}
          Download HTML
        </Button>
        <Button
          variant="tertiary"
          size="small"
          phoneSize="large"
          onClick={() =>
            downloadFile(getRunExportFileName(run, 'md'), markdown, 'text/markdown;charset=utf-8')
          }
        >
          <Download aria-hidden="true" />
          Download .md
        </Button>
        <Button
          variant="primary"
          size="small"
          phoneSize="large"
          className="max-sm:col-span-2"
          onClick={() => void copy()}
        >
          {isCopied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          Copy Markdown
        </Button>
      </Grid>
      <Text role="status" className="sr-only">
        {isCopied ? 'Copied the Markdown' : ''}
      </Text>
      {isMatching('failed', copyState) && (
        <Text role="alert" as="p" variant="body-sm" tone="negative" className="mt-3 text-right">
          {window.isSecureContext
            ? 'Couldn’t copy. Download the .md file instead.'
            : 'This browser copies only on localhost or HTTPS. Download the .md file instead.'}
        </Text>
      )}
    </Box>
  );
}
