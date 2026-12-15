import { Button, Icon, useCopyToClipboard } from 'design-system';
import { COPY_ICONS } from './copy-icons';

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
