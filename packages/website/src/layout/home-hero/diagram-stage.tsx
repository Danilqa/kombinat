import { Icon } from 'design-system';
import { Text } from 'design-system/primitives';
import { HUB_NOTE, TRIGGERS } from './data';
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
  outlets: spread(OUTLETS, 62, 266).map(x => ({ x, y: 376 })),
  isCompact: true,
};

interface DiagramStageLayoutProps {
  layout: DiagramLayout;
}

function DiagramStageLayout({ layout }: DiagramStageLayoutProps) {
  const { width, height, hub, center, orbit, orbitNode, triggers, outlets, isCompact } = layout;
  const noteY = center.y + orbit + 22;
  return (
    <Stage width={width} height={height}>
      <HorizonGlow width={width} top={pick(outlets, 0).y} />
      <Wires width={width} height={height}>
        {triggers.map((point, index) => (
          <Wire
            key={point.x}
            d={curveY(
              { x: point.x, y: point.y + (isCompact ? 46 : 20) },
              { x: center.x, y: center.y - hub / 2 - 8 },
            )}
            delay={index * STAGGER}
            length={22}
          />
        ))}
        {outlets.map((point, index) => (
          <Wire
            key={point.x}
            d={curveY({ x: center.x, y: noteY + 16 }, point)}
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
      <Place at={{ x: center.x, y: noteY }}>
        <Text variant="body-sm" tone="secondary" className="whitespace-nowrap">
          {HUB_NOTE}
        </Text>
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
