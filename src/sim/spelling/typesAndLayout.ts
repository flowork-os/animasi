export type SpellingRouteArchetype = 'straight' | 's_curve' | 'arc' | 'zigzag';

export interface SpellingStop {
  index: number;
  char: string;
  letter: string;
  color: string;
  x: number;
  z: number;
  rotY: number;
  headingRotY: number;
  distFromStart: number;
  distAlongPath: number;
}

export interface SpellingLayout {
  word: string;
  archetype: SpellingRouteArchetype;
  archetypeLabel: string;
  stops: SpellingStop[];
  letters: SpellingStop[];
  startX: number;
  startZ: number;
  endX: number;
  endZ: number;
  totalLength: number;
  totalDriveDist: number;
  speedMs: number;
  secondsPerLetter: number;
  celebrateSec: number;
  corridorHalfWidth: number;
  routeSeed?: number;
}

export interface SpellingTimelineState {
  letterIndex: number;
  nextLetterIndex: number;
  hitCount: number;
  secToNextLetter: number;
  letterProgress: number;
  phase: 'approach' | 'driving' | 'celebrating';
  targetDist: number;
  driveDist: number;
  zoomFactor: number;
  finishedWord: boolean;
  progress: number;
  activeChar: string;
}

const LETTER_PALETTE = ['#ef4444', '#f59e0b', '#22c55e', '#38bdf8', '#a855f7', '#ec4899', '#14b8a6'];

const ARCHETYPE_LABELS: Record<SpellingRouteArchetype, string> = {
  straight: 'Straight Lane',
  s_curve: 'S-Curve Track',
  arc: 'Rainbow Arc',
  zigzag: 'Zigzag Slalom',
};

export function parseWordList(rawInput: string): string[] {
  return String(rawInput || '')
    .split(/[\n,;]+/)
    .map((w) => w.trim().toUpperCase().replace(/[^A-Z0-9]/g, ''))
    .filter((w) => w.length > 0);
}

export function shortestAngleDelta(fromRad: number, toRad: number): number {
  return Math.atan2(Math.sin(toRad - fromRad), Math.cos(toRad - fromRad));
}

export function computeSpellingLayout(
  wordRaw: string,
  archetypeOrOpts: SpellingRouteArchetype | {
    mapSize?: number;
    secondsPerLetter?: number;
    celebrateSec?: number;
    routeSeed?: number;
    excludeArchetype?: SpellingRouteArchetype;
    archetype?: SpellingRouteArchetype;
    spacing?: number;
  } = 'straight',
  spacingArg = 12,
  secondsPerLetterArg = 4.2,
  celebrateSecArg = 2.8,
): SpellingLayout {
  const isOpts = typeof archetypeOrOpts === 'object';
  const archetypes: SpellingRouteArchetype[] = ['straight', 's_curve', 'arc', 'zigzag'];
  const routeSeed = isOpts ? (archetypeOrOpts.routeSeed ?? 0) : 0;
  const archetype: SpellingRouteArchetype = isOpts
    ? (archetypeOrOpts.archetype ??
        archetypes.filter((a) => a !== archetypeOrOpts.excludeArchetype)[Math.abs(routeSeed) % 3] ??
        'straight')
    : archetypeOrOpts;
  const spacing = isOpts ? (archetypeOrOpts.spacing ?? 12) : spacingArg;
  const secondsPerLetter = isOpts ? (archetypeOrOpts.secondsPerLetter ?? 4.2) : secondsPerLetterArg;
  const celebrateSec = isOpts ? (archetypeOrOpts.celebrateSec ?? 2.8) : celebrateSecArg;
  const word = String(wordRaw || 'HELLO').trim().toUpperCase() || 'HELLO';
  const chars = [...word];
  const stops: SpellingStop[] = [];
  let totalLength = 0;

  for (let i = 0; i < chars.length; i++) {
    const z = -i * spacing;
    let x = 0;
    if (archetype === 's_curve') x = Math.sin(i * 0.9) * 8.5;
    else if (archetype === 'arc') x = Math.sin((i / Math.max(1, chars.length - 1)) * Math.PI) * 11;
    else if (archetype === 'zigzag') x = (i % 2 === 0 ? -1 : 1) * 6;
    if (i > 0) {
      totalLength += Math.hypot(x - stops[i - 1].x, z - stops[i - 1].z);
    }
    stops.push({
      index: i,
      char: chars[i],
      letter: chars[i],
      color: LETTER_PALETTE[i % LETTER_PALETTE.length],
      x,
      z,
      rotY: 0,
      headingRotY: 0,
      distFromStart: totalLength,
      distAlongPath: totalLength,
    });
  }

  for (let i = 0; i < stops.length; i++) {
    const next = stops[Math.min(stops.length - 1, i + 1)];
    const prev = stops[Math.max(0, i - 1)];
    const yaw = Math.atan2(-(next.x - prev.x), -(next.z - prev.z));
    stops[i].rotY = yaw;
    stops[i].headingRotY = yaw;
  }

  const first = stops[0];
  const last = stops[stops.length - 1];
  const safeTotal = Math.max(12, totalLength);
  const speedMs = safeTotal / Math.max(1, chars.length * secondsPerLetter);
  return {
    word,
    archetype,
    archetypeLabel: ARCHETYPE_LABELS[archetype] ?? 'Straight Lane',
    stops,
    letters: stops,
    startX: first.x,
    startZ: first.z + 10,
    endX: last.x,
    endZ: last.z - 12,
    totalLength: safeTotal,
    totalDriveDist: safeTotal,
    speedMs,
    secondsPerLetter,
    celebrateSec,
    corridorHalfWidth: 10.5,
  };
}
