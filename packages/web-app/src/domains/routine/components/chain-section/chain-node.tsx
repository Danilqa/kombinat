import { Link } from 'react-router';
import { Text, VStack } from 'design-system/primitives';
import type { RoutineName } from 'domains/routine/ids';
import type { ChainLink } from 'domains/routine/types';
import { getRoutinePath } from '@web-app/paths';

interface ChainNodeProps {
  link: ChainLink;
  current: RoutineName;
}

interface ChainNodeTextProps {
  link: ChainLink;
}

function ChainNodeText({ link }: ChainNodeTextProps) {
  const note = link.startsAfter === null ? link.scheduleHuman : `After ${link.startsAfter}`;
  return (
    <>
      <Text font="mono" variant="body-sm" tone="fg" className="truncate" title={link.name}>
        {link.name}
      </Text>
      <Text variant="body-sm" tone="muted" className="truncate" title={note}>
        {note}
      </Text>
    </>
  );
}

export function ChainNode({ link, current }: ChainNodeProps) {
  const isCurrent = link.name === current;
  return isCurrent ? (
    <VStack
      aria-current="page"
      gap="0.5"
      radius="md"
      borderSide="all"
      border="default"
      surface="raised"
      className="min-w-0 px-3 py-2 sm:max-w-64"
    >
      <ChainNodeText link={link} />
    </VStack>
  ) : (
    <VStack
      asChild
      gap="0.5"
      radius="md"
      borderSide="all"
      border="strong"
      isDashed
      hoverBorder="fg-faint"
      hoverSurface="hover"
      focusSurface="hover"
      className="min-w-0 px-3 py-2 transition-colors sm:max-w-64"
    >
      <Link to={getRoutinePath(link.name)}>
        <ChainNodeText link={link} />
      </Link>
    </VStack>
  );
}
