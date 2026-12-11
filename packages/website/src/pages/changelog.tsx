import { ArrowUpRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { EmptyState, ErrorState, Icon, PageHeader, useScrollSpy } from 'design-system';
import { Box, Text } from 'design-system/primitives';
import { DocumentTitle } from 'web-app/layout';
import { QueryErrorBoundary } from 'web-app/query-boundary';
import { RELEASES_URL } from '../constants';
import { useChangelog } from '../domains/release/queries';
import { RELEASE_NOTES_SELECTOR, ReleaseEntry, ReleaseRail } from '../domains/release/components';

// Each release renders its markdown, so a long history opens a page at a time to stay quick on phones.
const PAGE_SIZE = 10;

function ChangelogReleases() {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const lastReleaseRef = useRef<HTMLLIElement>(null);
  const { data } = useChangelog();
  const { currentIndex, scrollToSection, containerRef, anchorRef } = useScrollSpy({
    sectionSelector: RELEASE_NOTES_SELECTOR,
  });
  const hasOlderReleases = data.length > visibleCount;

  useEffect(() => {
    const lastRelease = lastReleaseRef.current;
    if (!hasOlderReleases || lastRelease === null) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        setVisibleCount(count => count + PAGE_SIZE);
      },
      { rootMargin: '0px 0px 100% 0px' },
    );
    observer.observe(lastRelease);
    return () => observer.disconnect();
  }, [hasOlderReleases, visibleCount]);

  const showRelease = (index: number) => {
    setVisibleCount(count => Math.max(count, Math.ceil((index + 1) / PAGE_SIZE) * PAGE_SIZE));
    scrollToSection(index);
  };

  if (data.length === 0) return <EmptyState>No releases yet.</EmptyState>;
  return (
    <Box className="lg:grid lg:grid-cols-rail-main lg:gap-x-10">
      <Box className="sticky top-below-page-header hidden h-reading-rail self-start lg:block">
        <ReleaseRail
          releases={data}
          current={currentIndex}
          anchorRef={anchorRef}
          onSelect={showRelease}
        />
      </Box>
      <Box as="ol" ref={containerRef} divider="faint">
        {data.slice(0, visibleCount).map((release, index) => (
          <Box
            as="li"
            key={release.version}
            ref={index === visibleCount - 1 ? lastReleaseRef : undefined}
          >
            <ReleaseEntry release={release} isLatest={index === 0} />
          </Box>
        ))}
      </Box>
    </Box>
  );
}

export function ChangelogPage() {
  return (
    <Box>
      <DocumentTitle title="Changelog" />
      <PageHeader.Root
        title="Changelog"
        aside={
          <Text
            href={RELEASES_URL}
            target="_blank"
            rel="noreferrer"
            as="a"
            variant="body-sm"
            tone="muted"
            hoverTone="fg"
            className="group inline-flex items-center gap-0.5 transition-colors"
          >
            Release notes on GitHub
            <Icon
              icon={ArrowUpRight}
              size="xs"
              className="transition-transform duration-md ease-out-quint group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </Text>
        }
      />
      <QueryErrorBoundary
        renderError={() => (
          <ErrorState message="Can't load the changelog from GitHub. Reload the page or read the release notes there." />
        )}
      >
        <ChangelogReleases />
      </QueryErrorBoundary>
    </Box>
  );
}
