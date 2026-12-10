import { formatAbsolute, formatRelative } from 'utils/date-time';
import { useLiveText } from '../hooks/use-live-value';
import { cn } from '../utils';
import { Tooltip } from '../tooltip';

interface RelativeTimeProps {
  iso: string | null;
  // Lets keyboard users open the tooltip. Off by default to keep tables to one stop per link.
  isFocusable?: boolean;
  hasTooltip?: boolean;
  className?: string;
}

export function RelativeTime({
  iso,
  isFocusable = false,
  hasTooltip = true,
  className,
}: RelativeTimeProps) {
  const relative = useLiveText(now => (iso ? formatRelative(iso, now) : '-'));
  if (!iso) return <span className={cn('text-fg-muted', className)}>-</span>;
  if (!hasTooltip) {
    return (
      <time dateTime={iso} className={className}>
        {relative}
      </time>
    );
  }
  const absolute = formatAbsolute(iso);
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <time
          dateTime={iso}
          tabIndex={isFocusable ? 0 : undefined}
          className={cn('cursor-default whitespace-nowrap tabular-nums', className)}
        >
          {relative}
          <span className="sr-only"> ({absolute})</span>
        </time>
      </Tooltip.Trigger>
      <Tooltip.Content>{absolute}</Tooltip.Content>
    </Tooltip.Root>
  );
}
