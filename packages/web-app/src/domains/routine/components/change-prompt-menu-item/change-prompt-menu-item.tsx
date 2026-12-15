import { PencilLine } from 'lucide-react';
import { Link } from 'react-router';
import { DropdownMenu, Icon } from 'design-system';
import type { RoutineName } from 'domains/routine/ids';
import { getChangePromptPath } from '@web-app/paths';

interface ChangePromptMenuItemProps {
  routine: RoutineName;
}

export function ChangePromptMenuItem({ routine }: ChangePromptMenuItemProps) {
  return (
    <DropdownMenu.Item asChild>
      <Link to={getChangePromptPath(routine)}>
        <Icon icon={PencilLine} size="sm" />
        Change prompt and run
      </Link>
    </DropdownMenu.Item>
  );
}
