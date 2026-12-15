import { Check, Copy } from 'lucide-react';
import { isMatching } from 'ts-pattern';
import { Button, useCopyToClipboard, Icon } from 'design-system';
import { Text } from 'design-system/primitives';

interface CopyCommandButtonProps {
  label: string;
  command: string;
}

export function CopyCommandButton({ label, command }: CopyCommandButtonProps) {
  const { state, copy } = useCopyToClipboard();
  const isCopied = isMatching('copied', state);
  const hasFailed = isMatching('failed', state);

  return (
    <>
      <Button
        variant="secondary"
        size="small"
        phoneSize="large"
        title={command}
        onClick={() => copy(command)}
      >
        {isCopied ? <Icon icon={Check} size="sm" /> : <Icon icon={Copy} size="sm" />}
        {label}
      </Button>
      <Text role="status" className="sr-only">
        {isCopied ? 'Copied' : ''}
      </Text>
      {hasFailed && (
        <Text role="alert" as="p" variant="body-sm" tone="negative" className="basis-full">
          Couldn&rsquo;t copy. Copy it yourself:{' '}
          <Text as="code" font="mono" className="wrap-anywhere select-all">
            {command}
          </Text>
        </Text>
      )}
    </>
  );
}
