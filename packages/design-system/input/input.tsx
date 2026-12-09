import type { ComponentProps } from 'react';
import { fieldVariants } from '../field';

interface InputProps extends ComponentProps<'input'> {
  isMono?: boolean;
}

export function Input({ isMono = false, className, ...props }: InputProps) {
  return <input data-slot="input" className={fieldVariants({ isMono, className })} {...props} />;
}
