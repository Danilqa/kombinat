import { Check } from 'lucide-react';
import { Button, Icon } from 'design-system';

interface IncludeToggleProps {
  label: string;
  isOn: boolean;
  onToggle: () => void;
}

export function IncludeToggle({ label, isOn, onToggle }: IncludeToggleProps) {
  return (
    <Button
      variant="secondary"
      size="small"
      aria-pressed={isOn}
      phoneSize="large"
      onClick={onToggle}
    >
      {isOn && <Icon icon={Check} size="sm" />}
      {label}
    </Button>
  );
}
