import { Text, VStack } from 'design-system/primitives';
import type { HubNote } from './data';

export type HubNoteAlign = 'start' | 'center' | 'end';

const ALIGN_CLASSES: Record<HubNoteAlign, string> = {
  start: 'items-start',
  center: 'items-center text-center',
  end: 'items-end text-right',
};

interface HubNotesProps {
  notes: HubNote[];
  align: HubNoteAlign;
  isCompact: boolean;
}

export function HubNotes({ notes, align, isCompact }: HubNotesProps) {
  return (
    <VStack gap={isCompact ? '2' : '4'} className={ALIGN_CLASSES[align]}>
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
