import type { ComponentProps } from 'react';
import { fieldVariants } from '../field';

type TextareaVariant = 'body' | 'body-sm-relaxed';

interface TextareaProps extends ComponentProps<'textarea'> {
  variant?: TextareaVariant;
  isMono?: boolean;
}

export function Textarea({ variant = 'body', isMono = false, className, ...props }: TextareaProps) {
  return (
    <textarea
      data-slot="textarea"
      className={fieldVariants({ look: 'bare', variant, isMono, className })}
      {...props}
    />
  );
}
