import { useLiveText } from 'design-system';
import { Text } from 'design-system/primitives';
import { formatRelative } from 'utils/date-time';

interface LiveRelativeTimeProps {
  iso: string;
}

export function LiveRelativeTime({ iso }: LiveRelativeTimeProps) {
  const relative = useLiveText(now => formatRelative(iso, now));
  return (
    <Text as="time" dateTime={iso}>
      {relative}
    </Text>
  );
}
