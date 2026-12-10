import { useId } from 'react';
import { Badge, Markdown } from 'design-system';
import { Text, Grid, HStack, VStack } from 'design-system/primitives';
import type { ChangelogRelease } from 'domains/release/types';
import { formatDate } from 'utils/date-time';
import { ReleaseImages } from '../release-images';

export const RELEASE_NOTES_SELECTOR = '[data-release-notes]';

interface ReleaseEntryProps {
  release: ChangelogRelease;
  isLatest: boolean;
}

export function ReleaseEntry({ release, isLatest }: ReleaseEntryProps) {
  const titleId = useId();
  const { version, notes, images, publishedAt } = release;
  return (
    <Grid aria-labelledby={titleId} as="article" gap="3" className="py-8">
      <HStack
        as="header"
        isWrapping
        align="center"
        gapX="3"
        gapY="1"
        className="self-start lg:sr-only"
      >
        <HStack align="center" gap="2">
          <Text id={titleId} tabIndex={-1} as="h2" variant="title-md" tone="fg" isNumeric>
            {version}
          </Text>
          {isLatest && (
            <Badge variant="positive" size="small">
              Latest
            </Badge>
          )}
        </HStack>
        <Text dateTime={publishedAt} as="time" variant="body-sm" tone="muted" isNumeric>
          {formatDate(publishedAt)}
        </Text>
      </HStack>
      <VStack data-release-notes gap="4" className="max-w-2xl min-w-0">
        {notes && <Markdown source={notes} minHeadingLevel={3} listSpacing="none" />}
        {images.length > 0 && <ReleaseImages images={images} />}
      </VStack>
    </Grid>
  );
}
