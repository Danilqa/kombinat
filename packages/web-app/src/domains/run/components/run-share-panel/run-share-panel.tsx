import { Check, Copy, Download, FileCode, Loader, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { useId, useState, useTransition, type KeyboardEvent, type Ref } from 'react';
import { isMatching } from 'ts-pattern';
import { Button, CodeBlock, Icon, useCopyToClipboard } from 'design-system';
import { Box, HStack, Text, Grid } from 'design-system/primitives';
import { buildRunExport, getRunExportFileName } from 'domains/run/export';
import { getHiddenSecretsLabel } from 'domains/run/secrets';
import type { RunWithTranscript } from 'domains/run/types';
import { buildRunHtml } from './run-html';
import { downloadFile } from './download-file';
import { IncludeToggle } from './include-toggle';

// The whole file of a long run is megabytes, more than a preview needs and slow to lay out.
const PREVIEW_LENGTH = 20_000;

interface RunSharePanelProps extends RunWithTranscript {
  onClose: () => void;
  ref?: Ref<HTMLElement>;
}

export function RunSharePanel({ run, transcript, onClose, ref }: RunSharePanelProps) {
  const titleId = useId();
  const [hasToolCalls, setHasToolCalls] = useState(true);
  const [hasTokens, setHasTokens] = useState(true);
  const { state: copyState, copy } = useCopyToClipboard();
  const [isBuildingHtml, startBuildingHtml] = useTransition();
  const { markdown, sections, hiddenSecrets } = buildRunExport(
    { run, transcript },
    { hasToolCalls, hasTokens },
  );
  const isPreviewCut = markdown.length > PREVIEW_LENGTH;
  const preview = isPreviewCut ? `${markdown.slice(0, PREVIEW_LENGTH)}…` : markdown;
  const hiddenSecretsLabel = getHiddenSecretsLabel(hiddenSecrets);
  const isCopied = isMatching('copied', copyState);
  const hasHiddenSecrets = hiddenSecrets.length > 0;

  function downloadHtml() {
    if (isBuildingHtml) return;
    startBuildingHtml(async () => {
      const html = await buildRunHtml(run, sections).catch(() => null);
      if (html !== null) {
        downloadFile(getRunExportFileName(run, 'html'), html, 'text/html;charset=utf-8');
      }
    });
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
          onClick={downloadHtml}
        >
          {isBuildingHtml ? (
            <Icon size="sm" icon={Loader} spin="regular" />
          ) : (
            <Icon icon={FileCode} size="sm" />
          )}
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
          <Icon icon={Download} size="sm" />
          Download .md
        </Button>
        <Button
          variant="primary"
          size="small"
          phoneSize="large"
          className="max-sm:col-span-2"
          onClick={() => copy(markdown)}
        >
          {isCopied ? <Icon icon={Check} size="sm" /> : <Icon icon={Copy} size="sm" />}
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
