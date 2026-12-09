import { tv } from '../utils';

const inlineErrorVariants = tv({
  base: 'max-w-56 animate-in truncate text-body-sm text-negative duration-md fade-in slide-in-from-right-1',
});

interface InlineErrorProps {
  message: string;
}

export function InlineError({ message }: InlineErrorProps) {
  return (
    <span role="alert" title={message} className={inlineErrorVariants()}>
      {message}
    </span>
  );
}
