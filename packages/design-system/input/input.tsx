import type { ComponentProps } from 'react';
import { fieldVariants } from '../field';

type InputLook = 'field' | 'bare';

type InputVariant = 'body' | 'body-sm';

interface InputProps extends ComponentProps<'input'> {
  look?: InputLook;
  variant?: InputVariant;
  isMono?: boolean;
}

export function Input({
  look = 'field',
  variant,
  isMono = false,
  className,
  ...props
}: InputProps) {
  return (
    <input
      data-slot="input"
      className={fieldVariants({ look, variant, isMono, className })}
      {...props}
    />
  );
}
