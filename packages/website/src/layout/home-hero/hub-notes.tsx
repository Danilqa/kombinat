import { Text, VStack } from 'design-system/primitives';
import type { HubNote } from './data';

type HubSide = 'left' | 'right';

const SIDE_CLASSES: Record<HubSide, string> = {
  left: 'items-end text-right',
  right: 'items-start',
};

interface HubNotesProps {
  notes: HubNote[];
  side: HubSide;
  isCompact: boolean;
}

export function HubNotes({ notes, side, isCompact }: HubNotesProps) {
  return (
    <VStack gap={isCompact ? '3' : '4'} className={SIDE_CLASSES[side]}>
      {notes.map(note => (
        <Text
          key={note.word}
          variant={isCompact ? 'caption' : 'body-sm'}
          tone="secondary"
          className="whitespace-nowrap"
        >
          {note.lead}
          {isCompact ? <br /> : ' '}
          {note.word}
        </Text>
      ))}
    </VStack>
  );
}
