// The springs and the stretch come from Rubber Dock by DesignBookmark (MIT): https://designbookmark.com/motion/rubber-dock
interface Spring {
  stiffness: number;
  damping: number;
}

const LEADING_SPRING: Spring = { stiffness: 640, damping: 38 };
const TRAILING_SPRING: Spring = { stiffness: 150, damping: 16 };
const SETTLING_SPRING: Spring = { stiffness: 600, damping: 44 };

const FRAMES_PER_SECOND = 60;
const LONGEST_MOVE_FRAMES = 90;
const SETTLED_DISTANCE = 0.25;
const SETTLED_VELOCITY = 5;
const NARROWEST_WIDTH = 24;
const THINNEST_SCALE = 0.66;

interface SpringState {
  value: number;
  velocity: number;
}

interface Pose {
  left: SpringState;
  right: SpringState;
  top: SpringState;
  restWidth: SpringState;
}

type PoseSprings = Record<keyof Pose, Spring>;

export interface PillPlace {
  x: number;
  y: number;
  width: number;
  height: number;
  trackWidth: number;
}

export interface PillFrame {
  left: number;
  top: number;
  width: number;
  scale: number;
}

export interface RubberMove {
  from: Pose;
  to: PillPlace;
  springs: PoseSprings;
  frames: PillFrame[];
}

interface StartMoveOptions {
  previous: RubberMove | null;
  elapsedMs: number;
  to: PillPlace;
  isSameItem: boolean;
}

function toRest(value: number): SpringState {
  return { value, velocity: 0 };
}

function toRestPose({ x, y, width }: PillPlace): Pose {
  return {
    left: toRest(x),
    right: toRest(x + width),
    top: toRest(y),
    restWidth: toRest(width),
  };
}

// The closed form of an underdamped spring, which all of the springs above are.
function releaseSpring(
  { stiffness, damping }: Spring,
  from: SpringState,
  target: number,
  seconds: number,
): SpringState {
  const decay = damping / 2;
  const frequency = Math.sqrt(stiffness - decay ** 2);
  const offset = from.value - target;
  const envelope = Math.exp(-decay * seconds);
  const cos = Math.cos(frequency * seconds);
  const sin = Math.sin(frequency * seconds);
  return {
    value:
      target + envelope * (offset * cos + ((from.velocity + decay * offset) / frequency) * sin),
    velocity:
      envelope *
      (from.velocity * cos - ((decay * from.velocity + stiffness * offset) / frequency) * sin),
  };
}

function getPoseAt({ from, to, springs }: Omit<RubberMove, 'frames'>, seconds: number): Pose {
  const target = toRestPose(to);
  const release = (part: keyof Pose) =>
    releaseSpring(springs[part], from[part], target[part].value, seconds);
  return {
    left: release('left'),
    right: release('right'),
    top: release('top'),
    restWidth: release('restWidth'),
  };
}

function checkIsSettled(pose: Pose, to: PillPlace): boolean {
  const target = toRestPose(to);
  return (['left', 'right', 'top', 'restWidth'] as const).every(
    part =>
      Math.abs(pose[part].value - target[part].value) < SETTLED_DISTANCE &&
      Math.abs(pose[part].velocity) < SETTLED_VELOCITY,
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

// The pill keeps inside its track, so an overshoot never leaves the dock or makes a page scroll.
function toFrame({ left, right, top, restWidth }: Pose, to: PillPlace): PillFrame {
  const trackStart = Math.min(0, to.x);
  const trackEnd = Math.max(to.trackWidth, to.x + to.width);
  const start = clamp(Math.min(left.value, right.value), trackStart, trackEnd);
  const end = clamp(Math.max(left.value, right.value), trackStart, trackEnd);
  const width = Math.max(end - start, Math.min(NARROWEST_WIDTH, to.width));
  return {
    left: Math.min(start, trackEnd - width),
    top: top.value,
    width,
    scale: clamp(Math.sqrt(Math.max(restWidth.value, 1) / width), THINNEST_SCALE, 1),
  };
}

function getSprings(from: Pose, to: PillPlace, isSameItem: boolean): PoseSprings {
  const distance = to.x + to.width / 2 - (from.left.value + from.right.value) / 2;
  const isSliding = !isSameItem && Math.abs(distance) >= 1;
  const [left, right] =
    distance > 0 ? [TRAILING_SPRING, LEADING_SPRING] : [LEADING_SPRING, TRAILING_SPRING];
  return {
    left: isSliding ? left : SETTLING_SPRING,
    right: isSliding ? right : SETTLING_SPRING,
    top: SETTLING_SPRING,
    restWidth: SETTLING_SPRING,
  };
}

export function toRestFrame({ x, y, width }: PillPlace): PillFrame {
  return { left: x, top: y, width, scale: 1 };
}

export function getMoveDuration({ frames }: RubberMove): number {
  return (Math.max(frames.length - 1, 0) / FRAMES_PER_SECOND) * 1000;
}

export function placeAt(to: PillPlace): RubberMove {
  const from = toRestPose(to);
  return { from, to, springs: getSprings(from, to, true), frames: [] };
}

export function startMove({ previous, elapsedMs, to, isSameItem }: StartMoveOptions): RubberMove {
  if (previous === null) return placeAt(to);
  const from =
    elapsedMs < getMoveDuration(previous)
      ? getPoseAt(previous, elapsedMs / 1000)
      : toRestPose(previous.to);
  const move = { from, to, springs: getSprings(from, to, isSameItem) };
  if (checkIsSettled(from, to)) return { ...move, frames: [] };
  const frames = [toFrame(from, to)];
  for (let index = 1; index < LONGEST_MOVE_FRAMES; index += 1) {
    const pose = getPoseAt(move, index / FRAMES_PER_SECOND);
    if (checkIsSettled(pose, to)) break;
    frames.push(toFrame(pose, to));
  }
  return { ...move, frames: [...frames, toRestFrame(to)] };
}
