import { cn } from 'design-system';
import { Box } from 'design-system/primitives';
import type { AgentLogoKind } from './data';
import { AgentLogo } from './logos';
import { PLAY_CLASS, Place, type Point } from './stage';

const ORBITING: AgentLogoKind[] = ['claude', 'openai'];

interface ModelOrbitProps {
  center: Point;
  radius: number;
  node: number;
}

// A ring round the hub on which the marks of the models circle slowly and stay upright.
export function ModelOrbit({ center, radius, node }: ModelOrbitProps) {
  const diameter = radius * 2;
  return (
    <Place at={center}>
      <Box
        aria-hidden="true"
        className="relative rounded-full border border-dashed border-line-strong"
        style={{ width: diameter, height: diameter }}
      >
        <Box className={cn('absolute inset-0 motion-safe:animate-orbit', PLAY_CLASS)}>
          {ORBITING.map((kind, index) => (
            <Place key={kind} at={{ x: index === 0 ? 0 : diameter, y: radius }}>
              <Box
                className={cn(
                  'grid place-items-center rounded-full border border-line-strong bg-raised shadow-highlight motion-safe:animate-orbit-reverse',
                  PLAY_CLASS,
                )}
                style={{ width: node, height: node }}
              >
                <AgentLogo kind={kind} size={Math.round(node * 0.5)} />
              </Box>
            </Place>
          ))}
        </Box>
      </Box>
    </Place>
  );
}
