import { Check, Copy } from 'lucide-react';
import { isMatching } from 'ts-pattern';
import { Button, Icon, useCopyToClipboard } from 'design-system';
import { Text } from 'design-system/primitives';

interface CopyRulesButtonProps {
  rules: string[];
  hasOneRule: boolean;
}

export function CopyRulesButton({ rules, hasOneRule }: CopyRulesButtonProps) {
  const { state: copyState, copy } = useCopyToClipboard();
  const isCopied = isMatching('copied', copyState);

  function copyAll() {
    copy(rules.map(rule => `"${rule}"`).join(',\n'));
  }

  return (
    <>
      <Button variant="tertiary" size="small" phoneSize="large" onClick={copyAll}>
        {isCopied ? <Icon icon={Check} size="sm" /> : <Icon icon={Copy} size="sm" />}
        {hasOneRule ? 'Copy the rule' : 'Copy all rules'}
      </Button>
      <Text role="status" className="sr-only">
        {isCopied ? 'Copied' : ''}
      </Text>
    </>
  );
}
