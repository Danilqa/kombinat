import { SlidersHorizontal } from 'lucide-react';
import { Button, DropdownMenu, Icon } from 'design-system';

interface RoutinesViewMenuProps {
  isShowingTokens: boolean;
  onShowingTokensChange: (isShowingTokens: boolean) => void;
}

export function RoutinesViewMenu({
  isShowingTokens,
  onShowingTokensChange,
}: RoutinesViewMenuProps) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button variant="secondary" size="icon-small" tapArea="around" aria-label="View options">
          <Icon icon={SlidersHorizontal} size="sm" />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align="end" collisionPadding={16} className="w-56">
        <DropdownMenu.Label>Show</DropdownMenu.Label>
        <DropdownMenu.CheckboxItem
          checked={isShowingTokens}
          onCheckedChange={onShowingTokensChange}
          onSelect={event => event.preventDefault()}
        >
          Token usage
        </DropdownMenu.CheckboxItem>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}
