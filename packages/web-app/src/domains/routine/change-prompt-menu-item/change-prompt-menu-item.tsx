import { PencilLine } from 'lucide-react';
import { Link } from 'react-router';
import { DropdownMenu } from 'design-system';
import type { RoutineName } from 'domains/routine/ids';
import { getChangePromptPath } from '@web-app/paths';

interface ChangePromptMenuItemProps {
  routine: RoutineName;
}

export function ChangePromptMenuItem({ routine }: ChangePromptMenuItemProps) {
  return (
    <DropdownMenu.Item asChild>
      <Link to={getChangePromptPath(routine)}>
        <PencilLine aria-hidden="true" />
        Change prompt and run
      </Link>
    </DropdownMenu.Item>
  );
}
