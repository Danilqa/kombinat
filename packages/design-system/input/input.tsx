import type { ComponentProps } from 'react';
import { FIELD_CLASS_NAME } from '../field';
import { cn } from '../utils';

interface InputProps extends ComponentProps<'input'> {
  isMono?: boolean;
}

export function Input({ isMono = false, className, ...props }: InputProps) {
  return (
    <input
      data-slot="input"
      className={cn(FIELD_CLASS_NAME, isMono && 'font-mono', className)}
      {...props}
    />
  );
}
