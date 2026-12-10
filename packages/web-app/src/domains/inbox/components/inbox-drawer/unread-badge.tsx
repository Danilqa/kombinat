import { cn } from 'design-system';
import { Box, Text } from 'design-system/primitives';

const MAX_COUNT = 99;

interface UnreadBadgeProps {
  count: number;
  label: string;
  className?: string;
}

export function UnreadBadge({ count, label, className }: UnreadBadgeProps) {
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
      <Text aria-hidden="true">{count > MAX_COUNT ? `${MAX_COUNT}+` : count}</Text>
      <Text className="sr-only"> {label}</Text>
    </Box>
  );
}
