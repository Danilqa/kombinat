import { Check, Copy, Download, FileCode, Loader, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { useEffect, useId, useState, type KeyboardEvent, type Ref } from 'react';
import { isMatching } from 'ts-pattern';

import { Button, CodeBlock, cn } from 'design-system';
import { buildRunExport, getHiddenSecretsLabel, getRunExportFileName } from 'domains/run/export';
import type { RunWithTranscript } from 'domains/run/types';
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
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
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
      className={cn('max-sm:h-9', !isOn && 'text-fg-muted')}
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
    <section
      ref={ref}
      tabIndex={-1}
      aria-labelledby={titleId}
      onKeyDown={closeOnEscape}
      className="mb-6 animate-in rounded-xl border border-line bg-surface p-4 duration-md ease-out-quint outline-none fade-in slide-in-from-top-1 sm:p-5"
    >
      <header className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="text-body font-medium text-fg">
            Share this run
          </h2>
          <p className="mt-1 text-body-sm text-fg-muted">
            One file a teammate can read without your dashboard.
          </p>
        </div>
        <Button
          variant="tertiary"
          size="icon-small"
          className="-mt-1 -mr-1 max-sm:size-9"
          aria-label="Close"
          onClick={onClose}
        >
          <X aria-hidden="true" className="icon-md" />
        </Button>
      </header>
      <div role="group" aria-label="Include" className="mt-4 flex flex-wrap items-center gap-2">
        <span aria-hidden="true" className="mr-1 text-body-sm text-fg-muted">
          Include
        </span>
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
      </div>
      <CodeBlock label="Markdown preview" className="mt-3 max-h-72">
        {preview}
      </CodeBlock>
      {isPreviewCut && (
        <p className="mt-1.5 text-caption text-fg-muted">
          The preview shows the start. The file has the whole run.
        </p>
      )}
      <p
        className={cn(
          'mt-3 flex items-start gap-1.5 text-body-sm',
          hasHiddenSecrets ? 'text-warning' : 'text-positive',
        )}
      >
        {hasHiddenSecrets ? (
          <ShieldAlert aria-hidden="true" className="icon-sm shrink-0 icon-lh" />
        ) : (
          <ShieldCheck aria-hidden="true" className="icon-sm shrink-0 icon-lh" />
        )}
        <span className="min-w-0">{hiddenSecretsLabel}</span>
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:items-center sm:justify-end">
        <Button
          variant="tertiary"
          size="small"
          className="max-sm:h-9"
          aria-disabled={isBuildingHtml || undefined}
          onClick={() => void downloadHtml()}
        >
          {isBuildingHtml ? (
            <Loader aria-hidden="true" className="spin-in-place" />
          ) : (
            <FileCode aria-hidden="true" />
          )}
          Download HTML
        </Button>
        <Button
          variant="tertiary"
          size="small"
          className="max-sm:h-9"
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
          className="max-sm:col-span-2 max-sm:h-9"
          onClick={() => void copy()}
        >
          {isCopied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          Copy Markdown
        </Button>
      </div>
      <span role="status" className="sr-only">
        {isCopied ? 'Copied the Markdown' : ''}
      </span>
      {isMatching('failed', copyState) && (
        <p role="alert" className="mt-3 text-right text-body-sm text-negative">
          {window.isSecureContext
            ? 'Couldn’t copy. Download the .md file instead.'
            : 'This browser copies only on localhost or HTTPS. Download the .md file instead.'}
        </p>
      )}
    </section>
  );
}
