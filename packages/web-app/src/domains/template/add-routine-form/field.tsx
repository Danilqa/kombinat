import type { ReactNode } from 'react';
import { Box, Text } from 'design-system/primitives';

interface FieldProps {
  id: string;
  label: string;
  hint: ReactNode;
  error: string | null;
  children: ReactNode;
}

export function Field({ id, label, hint, error, children }: FieldProps) {
  return (
    <Box className="space-y-1.5">
      <Text htmlFor={id} as="label" variant="body-sm" weight="medium" tone="fg" className="block">
        {label}
      </Text>
      {children}
      <Text
        as="p"
        id={`${id}-hint`}
        variant="body-sm"
        tone={error === null ? 'muted' : 'negative'}
        className="wrap-anywhere"
      >
        {error ?? hint}
      </Text>
    </Box>
  );
}
