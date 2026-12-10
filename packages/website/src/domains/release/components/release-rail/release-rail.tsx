import type { Ref } from 'react';
import { Badge, WheelNav } from 'design-system';
import { Text } from 'design-system/primitives';
import type { ChangelogRelease } from 'domains/release/types';
import { formatDate } from 'utils/date-time';

interface ReleaseRailProps {
  releases: ChangelogRelease[];
  current: number;
  anchorRef: Ref<HTMLOListElement>;
  onSelect: (index: number) => void;
}

export function ReleaseRail({ releases, current, anchorRef, onSelect }: ReleaseRailProps) {
  return (
    <WheelNav.Root current={current} aria-label="Releases">
      <WheelNav.List ref={anchorRef}>
        {releases.map(({ version, publishedAt }, index) => (
          <WheelNav.Item key={version} index={index} onClick={() => onSelect(index)}>
            <Text isNumeric className="min-w-12">
              {version}
            </Text>
            <Text dateTime={publishedAt} as="time" isNumeric>
              {formatDate(publishedAt)}
            </Text>
            {index === 0 && (
              <Badge variant="positive" size="small">
                Latest
              </Badge>
            )}
          </WheelNav.Item>
        ))}
      </WheelNav.List>
    </WheelNav.Root>
  );
}
