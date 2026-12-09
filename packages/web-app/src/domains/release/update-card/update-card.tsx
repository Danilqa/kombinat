import { ArrowUpRight, Check, Copy, X } from 'lucide-react';
import { useEffect, useId, useState, type AnimationEvent } from 'react';

import {
  Button,
  HStack,
  Icon,
  Markdown,
  Text,
  VStack,
  checkPrefersReducedMotion,
  cn,
} from 'design-system';
import { getOfferedRelease } from 'domains/release/utils';
import { formatDayMonth } from 'utils/date-time';
import { useReleaseUpdate, useSkipRelease } from '../queries';

const COPIED_MS = 1500;

interface UpdateCommandProps {
  command: string;
}

function UpdateCommand({ command }: UpdateCommandProps) {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return;
    const timeout = setTimeout(() => setIsCopied(false), COPIED_MS);
    return () => clearTimeout(timeout);
  }, [isCopied]);

  async function copy() {
    await navigator.clipboard.writeText(command);
    setIsCopied(true);
  }

  return (
    <HStack
      radius="lg"
      borderSide="all"
      border="faint"
      surface="surface"
      align="center"
      gap="1"
      className="py-1 pr-1 pl-3"
    >
      <Text
        as="code"
        font="mono"
        variant="body-sm"
        tone="prose"
        className="min-w-0 flex-1 wrap-break-word"
      >
        {command}
      </Text>
      <Button
        variant="tertiary"
        size="icon-small"
        aria-label={isCopied ? 'Copied' : 'Copy the command'}
        onClick={() => void copy()}
      >
        {isCopied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      </Button>
    </HStack>
  );
}

// Closing the card skips its version, so it comes back only for a newer release.
// It is sticky rather than fixed, so it takes room at the end of the page and every row can scroll clear of it.
export function UpdateCard() {
  const titleId = useId();
  const [isClosing, setIsClosing] = useState(false);
  const { data } = useReleaseUpdate();
  const skipRelease = useSkipRelease();
  const offered = data === undefined ? null : getOfferedRelease(data);
  if (data === undefined || offered === null) return null;

  const { version } = offered;

  function skip() {
    setIsClosing(false);
    skipRelease(version);
  }

  function close() {
    if (checkPrefersReducedMotion()) skip();
    else setIsClosing(true);
  }

  function finishClosing(event: AnimationEvent<HTMLElement>) {
    if (isClosing && event.target === event.currentTarget) skip();
  }

  return (
    <VStack
      aria-labelledby={titleId}
      inert={isClosing}
      onAnimationEnd={finishClosing}
      as="aside"
      radius="xl"
      borderSide="all"
      border="default"
      surface="raised"
      variant="body-sm"
      tone="fg"
      shadow="popover"
      className={cn(
        'sticky bottom-[calc(--spacing(4)+env(safe-area-inset-bottom))] z-floating mx-4 mb-4 max-h-[min(30rem,calc(100dvh-2rem-env(safe-area-inset-top)-env(safe-area-inset-bottom)))] max-w-104 ease-out-quint',
        isClosing
          ? 'animate-out duration-sm fade-out-0 slide-out-to-bottom-2'
          : 'animate-in duration-lg fade-in-0 slide-in-from-bottom-2',
      )}
    >
      <header className="flex items-start gap-3 py-3 pr-2 pl-4">
        <div className="min-w-0 flex-1">
          <Text id={titleId} as="h2" variant="body" weight="medium">
            Kombinat {version} is available
          </Text>
          <Text as="p" tone="muted">
            You have {data.installedVersion}
          </Text>
        </div>
        <Button
          variant="tertiary"
          size="icon-small"
          aria-label={`Skip version ${version}`}
          title="Skip this version"
          onClick={close}
        >
          <Icon icon={X} size="md" />
        </Button>
      </header>
      <VStack
        tabIndex={0}
        role="region"
        aria-label="Changelog"
        borderSide="y"
        border="faint"
        gap="4"
        className="min-h-0 overflow-y-auto px-4 py-3"
      >
        {data.releases.map(release => (
          <section key={release.version}>
            <HStack as="h3" variant="caption" tone="muted" align="baseline" justify="between">
              <Text weight="medium" tone="secondary">
                {release.version}
              </Text>
              <time dateTime={release.publishedAt}>
                {formatDayMonth(new Date(release.publishedAt))}
              </time>
            </HStack>
            {release.notes && <Markdown source={release.notes} minHeadingLevel={3} size="small" />}
          </section>
        ))}
      </VStack>
      <footer className="flex flex-col gap-2 px-4 py-3">
        {data.updateCommand !== null && (
          <>
            <Text as="p" tone="muted">
              To update, run this in your routines folder:
            </Text>
            <UpdateCommand command={data.updateCommand} />
          </>
        )}
        <Text
          href={offered.url}
          target="_blank"
          rel="noreferrer"
          as="a"
          tone="muted"
          hoverTone="fg"
          className="group inline-flex w-fit items-center gap-0.5 transition-colors"
        >
          Release notes on GitHub
          <Icon
            icon={ArrowUpRight}
            size="xs"
            className="transition-transform duration-md ease-out-quint group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </Text>
      </footer>
    </VStack>
  );
}
