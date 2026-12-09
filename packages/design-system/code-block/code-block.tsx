import type { ReactNode } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../utils';

const codeBlockVariants = cva(
  'overflow-auto rounded-lg border p-3 font-mono text-body-sm wrap-break-word whitespace-pre-wrap',
  {
    variants: {
      tone: {
        default: 'border-line-faint bg-raised text-fg-prose',
        negative: 'border-transparent bg-negative-soft text-negative',
      },
    },
    defaultVariants: { tone: 'default' },
  },
);

interface CodeBlockProps extends VariantProps<typeof codeBlockVariants> {
  label: string;
  children: ReactNode;
  className?: string;
}

// Height-capped blocks scroll, so they are focusable named regions that keyboard users can scroll.
export function CodeBlock({ label, children, tone = 'default', className }: CodeBlockProps) {
  return (
    <pre
      tabIndex={0}
      role="region"
      aria-label={label}
      className={cn(codeBlockVariants({ tone }), className)}
    >
      {children}
    </pre>
  );
}
