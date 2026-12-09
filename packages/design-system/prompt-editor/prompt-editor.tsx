import type { KeyboardEvent, ReactNode, Ref } from 'react';
import { Card } from '../card';
import { Kbd } from '../kbd';
import { Textarea } from '../textarea';
import { checkIsApplePlatform } from '../environment';
import { tv } from '../utils';

const promptEditorVariants = tv({
  slots: {
    header:
      'flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-6 py-2.5 text-body-sm text-fg-muted',
    input: 'min-h-editor w-full resize-y p-6',
    footer: 'flex items-center gap-3 border-t border-line px-6 py-2.5 text-body-sm text-fg-muted',
    shortcut: 'flex shrink-0 items-center gap-1.5 max-sm:hidden',
  },
  variants: {
    hasFooter: {
      true: { footer: 'justify-between' },
      false: { footer: 'justify-end max-sm:hidden' },
    },
  },
});

const { header: headerSlot, input, footer: footerSlot, shortcut } = promptEditorVariants();

function checkIsSubmitShortcut(event: KeyboardEvent): boolean {
  return event.key === 'Enter' && (event.metaKey || event.ctrlKey);
}

function submitOnShortcut(event: KeyboardEvent<HTMLTextAreaElement>) {
  if (!checkIsSubmitShortcut(event)) return;
  event.preventDefault();
  event.currentTarget.form?.requestSubmit();
}

interface PromptEditorProps {
  value: string;
  label: string;
  submitLabel: string;
  onChange: (value: string) => void;
  header?: ReactNode;
  footer?: ReactNode;
  placeholder?: string;
  autoFocus?: boolean;
  inputClassName?: string;
  ref?: Ref<HTMLTextAreaElement>;
}

export function PromptEditor({
  value,
  label,
  submitLabel,
  onChange,
  header,
  footer,
  placeholder,
  autoFocus,
  inputClassName,
  ref,
}: PromptEditorProps) {
  return (
    <Card.Root hasFocusBorder>
      {header && <div className={headerSlot()}>{header}</div>}
      <Textarea
        ref={ref}
        aria-label={label}
        value={value}
        placeholder={placeholder}
        autoFocus={autoFocus}
        onChange={event => onChange(event.target.value)}
        onKeyDown={submitOnShortcut}
        spellCheck={false}
        variant="body-sm-relaxed"
        isMono
        className={input({ className: inputClassName })}
      />
      {/* Phones have no shortcut, so a footer without its own content would stay empty. */}
      <div className={footerSlot({ hasFooter: Boolean(footer) })}>
        {footer}
        <span className={shortcut()}>
          <Kbd>{checkIsApplePlatform() ? '⌘↵' : 'Ctrl ↵'}</Kbd> to {submitLabel}
        </span>
      </div>
    </Card.Root>
  );
}
