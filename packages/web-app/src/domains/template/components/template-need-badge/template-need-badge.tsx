import { GitBranch, Laptop, SquareTerminal } from 'lucide-react';
import { match } from 'ts-pattern';
import { Badge, Icon } from 'design-system';
import type { RoutineTemplateNeed } from 'domains/template/types';
import { getTemplateNeedLabel } from 'domains/template/utils';

interface TemplateNeedBadgeProps {
  need: RoutineTemplateNeed;
}

export function TemplateNeedBadge({ need }: TemplateNeedBadgeProps) {
  return (
    <Badge size="small" variant="info">
      {match(need)
        .with('git-repository', () => <Icon icon={GitBranch} size="xs" />)
        .with('github-cli', () => <Icon icon={SquareTerminal} size="xs" />)
        .with('macos', () => <Icon icon={Laptop} size="xs" />)
        .exhaustive()}
      {getTemplateNeedLabel(need)}
    </Badge>
  );
}
