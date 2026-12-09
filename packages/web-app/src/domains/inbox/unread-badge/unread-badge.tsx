import { cn } from 'design-system';
import { Box, Text } from 'design-system/primitives';

interface UnreadBadgeProps {
  count: number;
  max?: number;
  className?: string;
}

export function UnreadBadge({ count, max = Infinity, className }: UnreadBadgeProps) {
  return (
    <Box
      as="span"
      radius="full"
      surface="fg"
      variant="caption"
      leading="snug"
      tone="page"
      isNumeric
      className={cn(
        'min-w-4.5 animate-in px-1.5 text-center duration-md zoom-in-90 fade-in',
        className,
      )}
    >
      <Text aria-hidden="true">{count > max ? `${max}+` : count}</Text>
      <Text className="sr-only"> {count} unread</Text>
    </Box>
  );
}
