import { Button, type CopyState, Icon, useCopyToClipboard } from 'design-system';
import { Text } from 'design-system/primitives';
import { COPY_ICONS } from './copy-icons';
import { INSTALL_PROMPT } from './install-prompt';

const PROMPT_LABELS: Record<CopyState, string> = {
  idle: 'Copy prompt',
  copied: 'Copied',
  failed: 'Could not copy',
};

export function CopyPromptButton() {
  const { state, copy } = useCopyToClipboard({ failedMs: 2000 });
  return (
    <Button variant="secondary" isGlass onClick={() => copy(INSTALL_PROMPT)}>
      <Icon icon={COPY_ICONS[state]} size="sm" />
      <Text aria-live="polite">{PROMPT_LABELS[state]}</Text>
    </Button>
  );
}
