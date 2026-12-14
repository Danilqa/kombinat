import { Icon } from 'design-system';
import { Text, VStack } from 'design-system/primitives';
import { HUB_NOTES_LEFT, HUB_NOTES_RIGHT, TRIGGERS, type HubNote } from './data';
import { HorizonGlow } from './horizon-glow';
import { ModelOrbit } from './model-orbit';
import { AppIcon, Chip } from './parts';
import {
  Place,
  ResponsiveStage,
  Stage,
  TRAVEL_S,
  Wire,
  Wires,
  curveY,
  pick,
  spread,
  type Point,
} from './stage';

const STAGGER = 0.22;
const OUT_START = TRAVEL_S + 0.15;
const OUTLETS = 3;
// When the beams out of the hub reach the routine files below the stage.
export const OUTLETS_REACHED_S = OUT_START + TRAVEL_S;

interface DiagramLayout {
  width: number;
  height: number;
  hub: number;
  center: Point;
  orbit: number;
  orbitNode: number;
  triggers: Point[];
  outlets: Point[];
  isCompact: boolean;
}

const DESKTOP: DiagramLayout = {
  width: 960,
  height: 440,
  hub: 104,
  center: { x: 480, y: 226 },
  orbit: 104,
  orbitNode: 40,
  triggers: spread(4, 210, 750).map(x => ({ x, y: 36 })),
  outlets: spread(OUTLETS, 300, 660).map(x => ({ x, y: 440 })),
  isCompact: false,
};

const PHONE: DiagramLayout = {
  width: 328,
  height: 376,
  hub: 80,
  center: { x: 164, y: 200 },
  orbit: 76,
  orbitNode: 34,
  triggers: spread(4, 40, 288).map(x => ({ x, y: 20 })),
  outlets: spread(OUTLETS, 104, 224).map(x => ({ x, y: 376 })),
  isCompact: true,
};

type HubSide = 'left' | 'right';

// Each side lines its notes up against the ring.
const SIDE_CLASSES: Record<HubSide, string> = {
  left: 'items-end text-right',
  right: 'items-start',
};

interface HubNotesProps {
  notes: HubNote[];
  side: HubSide;
  isCompact: boolean;
}

// The notes on one side of the hub, facing it. On a phone each breaks after "Your" to fit beside the ring.
function HubNotes({ notes, side, isCompact }: HubNotesProps) {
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

interface DiagramStageLayoutProps {
  layout: DiagramLayout;
}

function DiagramStageLayout({ layout }: DiagramStageLayoutProps) {
  const { width, height, hub, center, orbit, orbitNode, triggers, outlets, isCompact } = layout;
  const noteX = orbit + orbitNode / 2 + (isCompact ? 8 : 20);
  return (
    <Stage width={width} height={height}>
      <HorizonGlow width={width} top={pick(outlets, 0).y} />
      <Wires width={width} height={height}>
        {triggers.map((point, index) => (
          <Wire
            key={point.x}
            d={curveY(
              { x: point.x, y: point.y + (isCompact ? 70 : 20) },
              { x: center.x, y: center.y - hub / 2 - 8 },
            )}
            delay={index * STAGGER}
            length={22}
          />
        ))}
        {outlets.map((point, index) => (
          <Wire
            key={point.x}
            d={curveY({ x: center.x, y: center.y + orbit + 8 }, point)}
            delay={OUT_START + index * STAGGER}
            length={22}
          />
        ))}
      </Wires>
      <ModelOrbit center={center} radius={orbit} node={orbitNode} />
      {TRIGGERS.map((trigger, index) => (
        <Place key={trigger.title} at={pick(triggers, index)} anchor={isCompact ? 'top' : 'center'}>
          <Chip
            icon={<Icon icon={trigger.icon} size="md" tone={isCompact ? 'fg' : 'secondary'} />}
            label={trigger.title}
            delay={index * STAGGER}
            isIconOnly={isCompact}
          />
        </Place>
      ))}
      <Place at={center}>
        <AppIcon size={hub} delay={TRAVEL_S - 0.1} />
      </Place>
      <Place at={{ x: center.x - noteX, y: center.y }} anchor="right">
        <HubNotes notes={HUB_NOTES_LEFT} side="left" isCompact={isCompact} />
      </Place>
      <Place at={{ x: center.x + noteX, y: center.y }} anchor="left">
        <HubNotes notes={HUB_NOTES_RIGHT} side="right" isCompact={isCompact} />
      </Place>
    </Stage>
  );
}

export function DiagramStage() {
  return (
    <ResponsiveStage
      desktop={<DiagramStageLayout layout={DESKTOP} />}
      phone={<DiagramStageLayout layout={PHONE} />}
    />
  );
}
