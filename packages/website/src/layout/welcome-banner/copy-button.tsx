import { Check, Copy, X, type LucideIcon } from 'lucide-react';
import { Button, type CopyState, Icon, useCopyToClipboard } from 'design-system';
import { Text } from 'design-system/primitives';
import { INSTALL_PROMPT } from './install-prompt';

const COPY_ICONS: Record<CopyState, LucideIcon> = { idle: Copy, copied: Check, failed: X };

const PROMPT_LABELS: Record<CopyState, string> = {
  idle: 'Copy prompt',
  copied: 'Copied',
  failed: 'Could not copy',
};

// Copies the prompt for an agent and says so for a moment, or that the browser refused.
export function CopyPromptButton() {
  const { state, copy } = useCopyToClipboard({ failedMs: 2000 });
  return (
    <Button variant="secondary" isGlass onClick={() => copy(INSTALL_PROMPT)}>
      <Icon icon={COPY_ICONS[state]} size="sm" />
      <Text aria-live="polite">{PROMPT_LABELS[state]}</Text>
    </Button>
  );
}

interface CopyIconButtonProps {
  text: string;
  label: string;
}

export function CopyIconButton({ text, label }: CopyIconButtonProps) {
  const { state, copy } = useCopyToClipboard({ failedMs: 2000 });
  return (
    <Button variant="tertiary" size="icon-small" aria-label={label} onClick={() => copy(text)}>
      <Icon icon={COPY_ICONS[state]} size="sm" />
    </Button>
  );
}
