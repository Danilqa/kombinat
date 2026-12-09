import { useId } from 'react';
import { Badge, Markdown } from 'design-system';
import { Text, Grid, HStack, VStack } from 'design-system/primitives';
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
    <Grid
      aria-labelledby={titleId}
      as="article"
      gapX="10"
      gapY="3"
      className="py-8 lg:grid-cols-label-main"
    >
      <HStack
        as="header"
        isWrapping
        align="center"
        gapX="3"
        gapY="1"
        className="self-start lg:sticky lg:top-below-page-header lg:z-raised lg:flex-col lg:items-start"
      >
        <HStack align="center" gap="2">
          <Text id={titleId} as="h2" variant="title-md" tone="fg" isNumeric>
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
      <VStack gap="4" className="max-w-2xl min-w-0">
        {notes && <Markdown source={notes} minHeadingLevel={3} listSpacing="none" />}
        {images.length > 0 && <ReleaseImages images={images} />}
      </VStack>
    </Grid>
  );
}
