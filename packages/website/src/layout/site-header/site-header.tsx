import { BrandMark, useHeightProperty } from 'design-system';
import { Box, HStack } from 'design-system/primitives';
import { DocsLink } from '../docs-link';
import { GithubLink } from '../github-link';
import { StarBar } from '../star-bar';

export function SiteHeader() {
  const headerRef = useHeightProperty('--app-header-height');
  return (
    <>
      <Box aria-hidden="true" className="scroll-fade top-below-app-header max-sm:after:h-2" />
      <Box
        as="header"
        ref={headerRef}
        surface="frosted"
        className="sticky top-0 z-overlay mb-6 pt-safe max-sm:mb-2"
      >
        <StarBar />
        <HStack
          align="center"
          gap="2"
          className="mx-auto max-w-page px-4 pt-4 pb-3 sm:px-6 sm:pt-6 sm:pb-4"
        >
          <HStack
            asChild
            radius="md"
            variant="title-md"
            tone="fg"
            align="center"
            gap="2"
            className="mr-auto shrink-0"
          >
            <a href="/">
              <BrandMark />
              Kombinat
            </a>
          </HStack>
          <DocsLink />
          <GithubLink />
        </HStack>
      </Box>
    </>
  );
}
