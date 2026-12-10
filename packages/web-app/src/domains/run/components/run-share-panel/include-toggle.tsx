import { Check } from 'lucide-react';
import { Button } from 'design-system';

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
      {isOn && <Check aria-hidden="true" />}
      {label}
    </Button>
  );
}
