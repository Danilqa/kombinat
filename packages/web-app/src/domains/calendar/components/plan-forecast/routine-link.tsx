import { Link } from 'react-router';
import { Text } from 'design-system/primitives';
import type { RoutineForecast } from 'domains/calendar/types';
import { getRoutinePath } from '@web-app/paths';

interface RoutineLinkProps {
  routine: RoutineForecast['routine'];
}

export function RoutineLink({ routine }: RoutineLinkProps) {
  return (
    <Text asChild hasHoverUnderline font="mono" variant="body-sm" tone="fg" className="truncate">
      <Link to={getRoutinePath(routine)} title={routine}>
        {routine}
      </Link>
    </Text>
  );
}
