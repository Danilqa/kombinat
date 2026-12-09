import { useId } from 'react';
import { Badge, Markdown, Text } from 'design-system';
import type { ChangelogRelease } from 'domains/release/types';
import { formatDate } from 'utils/date-time';
import { ReleaseImages } from '../release-images';

interface ReleaseEntryProps {
  release: ChangelogRelease;
  isLatest: boolean;
}

export function ReleaseEntry({ release, isLatest }: ReleaseEntryProps) {
  const titleId = useId();
  const { version, notes, images, publishedAt } = release;
  return (
    <article
      aria-labelledby={titleId}
      className="grid gap-x-10 gap-y-3 py-8 lg:grid-cols-[10rem_minmax(0,1fr)]"
    >
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 self-start lg:sticky lg:top-below-page-header lg:z-raised lg:flex-col lg:items-start">
        <div className="flex items-center gap-2">
          <Text id={titleId} as="h2" variant="title-md" tone="fg" isNumeric>
            {version}
          </Text>
          {isLatest && (
            <Badge variant="positive" size="small">
              Latest
            </Badge>
          )}
        </div>
        <Text dateTime={publishedAt} as="time" variant="body-sm" tone="muted" isNumeric>
          {formatDate(publishedAt)}
        </Text>
      </header>
      <div className="flex max-w-2xl min-w-0 flex-col gap-4">
        {notes && <Markdown source={notes} minHeadingLevel={3} listSpacing="none" />}
        {images.length > 0 && <ReleaseImages images={images} />}
      </div>
    </article>
  );
}
