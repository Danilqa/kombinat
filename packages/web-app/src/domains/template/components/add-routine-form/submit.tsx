import { Loader, Plus } from 'lucide-react';
import { Button, Icon, cn } from 'design-system';
import { Box, Text } from 'design-system/primitives';

interface SubmitProps {
  isPending: boolean;
  error: string | null;
  className?: string;
}

export function Submit({ isPending, error, className }: SubmitProps) {
  return (
    <Box className={cn('space-y-3', className)}>
      <Button
        type="submit"
        phoneSize="field"
        className="w-full"
        aria-disabled={isPending || undefined}
      >
        {isPending ? (
          <Icon icon={Loader} size="sm" spin="regular" />
        ) : (
          <Icon icon={Plus} size="sm" />
        )}
        Add routine
      </Button>
      {error !== null && (
        <Text role="alert" as="p" variant="body-sm" tone="negative" className="wrap-anywhere">
          {error}
        </Text>
      )}
    </Box>
  );
}
