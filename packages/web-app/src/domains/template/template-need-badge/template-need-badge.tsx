import { GitBranch, Laptop, SquareTerminal } from 'lucide-react';
import { match } from 'ts-pattern';
import { Badge } from 'design-system';
import type { RoutineTemplateNeed } from 'domains/template/types';
import { getTemplateNeedLabel } from 'domains/template/utils';

interface TemplateNeedBadgeProps {
  need: RoutineTemplateNeed;
}

export function TemplateNeedBadge({ need }: TemplateNeedBadgeProps) {
  return (
    <Badge size="small" variant="info">
      {match(need)
        .with('git-repository', () => <GitBranch aria-hidden="true" />)
        .with('github-cli', () => <SquareTerminal aria-hidden="true" />)
        .with('macos', () => <Laptop aria-hidden="true" />)
        .exhaustive()}
      {getTemplateNeedLabel(need)}
    </Badge>
  );
}
