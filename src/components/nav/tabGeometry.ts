export const TAB_COUNT = 5;
export const ROW_LIMIT = 640;
export const TAB_HEIGHT = 70;
export const ICON_LIFT = 7;

export type WaveFrame = {
  position: number;
  visibility: number;
  swell: number;
  lean: number;
  focus: number[];
};

export function restingWave(index: number): WaveFrame {
  'worklet';
  return {
    position: Math.max(0, index), visibility: Number(index >= 0), swell: 0, lean: 0,
    focus: [0, 1, 2, 3, 4].map(i => Number(i === index)),
  };
}

export function waveDuration(distance: number) {
  'worklet';
  return 500 + Math.max(0, Math.min(3, distance - 1)) * (250 / 3);
}

function smooth(t: number) {
  'worklet';
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
}

// A single clock drives the rim, the recess and both icons. The starting
// frame may be partway through another trip when the user changes direction.
export function sampleWave(from: WaveFrame, target: number, elapsed: number, duration: number): WaveFrame {
  'worklet';
  const distance = target < 0 ? 0 : target - from.position;
  const release = smooth(elapsed / 160);
  const arrival = smooth((elapsed - (duration - 200)) / 200);
  const start = Math.min(120, duration * 0.16) * (1 - from.swell);
  const travel = smooth((elapsed - start) / (duration - start - 60));
  const swell = 4 * travel * (1 - travel) * Math.min(1, Math.abs(distance));
  const blend = smooth(elapsed / 180);
  const height = Math.min(1, from.swell * (1 - blend) + swell);
  return {
    position: from.position + distance * travel,
    visibility: from.visibility + (Number(target >= 0) - from.visibility) * blend,
    swell: height,
    lean: from.lean * (1 - blend) + Math.sign(distance) * swell,
    focus: from.focus.map((value, index) =>
      index === target ? value + (1 - value) * arrival : value * (1 - release)),
  };
}

export function waveCurve(width: number, position: number, visibility: number, swell = 0, lean = 0) {
  'worklet';
  const slot = Math.min(width, ROW_LIMIT) / TAB_COUNT;
  const x = width / 2 + (position - 2) * slot;
  const radius = 38 + 16 * swell;
  const edge = Math.min(x, width - x);
  const left = Math.min(radius - lean * 8, edge);
  const right = Math.min(radius + lean * 8, edge);
  const bottom = 0.5 + (16 + 9 * swell) * visibility;
  return [
    'M' + (x - left) + ' 0.5',
    'C' + (x - left * 0.56) + ' 0.5 ' + (x - left * 0.61) + ' ' + bottom + ' ' + x + ' ' + bottom,
    'C' + (x + right * 0.61) + ' ' + bottom + ' ' + (x + right * 0.56) + ' 0.5 ' + (x + right) + ' 0.5',
  ].join(' ');
}

export function tabBarPath(width: number, height: number, position: number, visibility: number, swell = 0, lean = 0) {
  'worklet';
  const curve = waveCurve(width, position, visibility, swell, lean);
  return 'M0 0.5 L' + curve.slice(1) + ' H' + width + ' V' + height + ' H0 Z';
}
