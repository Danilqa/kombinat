import type { KeyboardEvent, ReactNode, Ref } from 'react';
import { Card, Kbd, Textarea, cn } from 'design-system';
import { HStack } from 'design-system/primitives';
import { isApplePlatform } from '@web-app/hooks';

const SUBMIT_SHORTCUT_LABEL = isApplePlatform ? '⌘↵' : 'Ctrl ↵';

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
  label?: string;
  submitLabel?: string;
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
  label = 'Prompt',
  submitLabel = 'run',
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
      {header && (
        <HStack
          borderSide="bottom"
          border="default"
          variant="body-sm"
          tone="muted"
          isWrapping
          align="center"
          className="gap-x-3 gap-y-1 px-6 py-2.5"
        >
          {header}
        </HStack>
      )}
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
        className={cn('min-h-editor w-full resize-y p-6', inputClassName)}
      />
      {/* Phones have no shortcut, so a footer without its own content would stay empty. */}
      <HStack
        borderSide="top"
        border="default"
        variant="body-sm"
        tone="muted"
        align="center"
        justify="between"
        gap="3"
        className={cn('px-6 py-2.5', !footer && 'justify-end max-sm:hidden')}
      >
        {footer}
        <HStack as="span" align="center" gap="1.5" className="shrink-0 max-sm:hidden">
          <Kbd>{SUBMIT_SHORTCUT_LABEL}</Kbd> to {submitLabel}
        </HStack>
      </HStack>
    </Card.Root>
  );
}
