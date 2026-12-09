import type { ReleaseImage } from 'domains/release/types';
import { Box, HStack } from 'design-system/primitives';

interface ReleaseImagesProps {
  images: ReleaseImage[];
}

// Phone screenshots come with a width in pixels and share a row, so on a phone they shrink rather
// than stack.
export function ReleaseImages({ images }: ReleaseImagesProps) {
  return (
    <HStack isWrapping align="start" gap="3">
      {images.map(({ src, alt, width }) => (
        <Box
          as="img"
          key={src}
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          style={width === null ? undefined : { maxWidth: width }}
          radius="lg"
          borderSide="all"
          border="faint"
          surface="raised"
          className={width === null ? 'min-h-20 w-full' : 'min-h-20 min-w-0 flex-1 basis-0'}
        />
      ))}
    </HStack>
  );
}
