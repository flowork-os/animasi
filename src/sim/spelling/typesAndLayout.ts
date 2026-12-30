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
  const secondsPerLetter = isOpts ? (archetypeOrOpts.secondsPerLetter ?? 4.2) : secondsPerLetterArg;
  const celebrateSec = isOpts ? (archetypeOrOpts.celebrateSec ?? 2.8) : celebrateSecArg;
  const mapSize = isOpts ? (archetypeOrOpts.mapSize ?? 240) : 240;
  const word = String(wordRaw || 'HELLO').trim().toUpperCase() || 'HELLO';
  const chars = [...word];
  const rawSpacing = isOpts
    ? (archetypeOrOpts.spacing ?? Math.max(22, Math.min(54, secondsPerLetter * 8.0)))
    : spacingArg;
  const maxRouteSpan = Math.max(60, mapSize * 0.68);
  const spacing = chars.length > 1
    ? Math.max(18, Math.min(rawSpacing, maxRouteSpan / (chars.length - 1)))
    : rawSpacing;
  const localStops: Array<{ x: number; z: number }> = [];
  let totalLength = 0;

  for (let i = 0; i < chars.length; i++) {
    const z = ((chars.length - 1) * 0.5 - i) * spacing;
    let x = 0;
    const waveAmp = Math.min(18, spacing * 0.42);
    if (archetype === 's_curve') x = Math.sin(i * 0.95) * waveAmp;
    else if (archetype === 'arc') x = Math.sin((i / Math.max(1, chars.length - 1)) * Math.PI) * waveAmp * 1.15;
    else if (archetype === 'zigzag') x = (i % 2 === 0 ? -1 : 1) * waveAmp * 0.72;
    if (i > 0) {
      totalLength += Math.hypot(x - localStops[i - 1].x, z - localStops[i - 1].z);
    }
    localStops.push({ x, z });
  }

  // Spread route across the map using routeSeed (avoid always centering at 0,0 facing north)
  const safeHalf = Math.max(40, mapSize * 0.36);
  const rotAngle = isOpts && routeSeed !== 0 ? ((Math.abs(routeSeed * 2654435761) % 360) * Math.PI) / 180 : 0;
  const cosR = Math.cos(rotAngle);
  const sinR = Math.sin(rotAngle);
  let minRx = Infinity, maxRx = -Infinity, minRz = Infinity, maxRz = -Infinity;
  const rotated = localStops.map((p) => {
    const rx = p.x * cosR - p.z * sinR;
    const rz = p.x * sinR + p.z * cosR;
    minRx = Math.min(minRx, rx); maxRx = Math.max(maxRx, rx);
    minRz = Math.min(minRz, rz); maxRz = Math.max(maxRz, rz);
    return { x: rx, z: rz };
  });
  const roomX = Math.max(0, safeHalf - (maxRx - minRx) * 0.5);
  const roomZ = Math.max(0, safeHalf - (maxRz - minRz) * 0.5);
  const randX = isOpts && routeSeed !== 0 ? (((Math.abs(routeSeed * 1597334677) % 1000) / 500) - 1) : 0;
  const randZ = isOpts && routeSeed !== 0 ? (((Math.abs(routeSeed * 3812015801) % 1000) / 500) - 1) : 0;
  const shiftX = randX * roomX * 0.72;
  const shiftZ = randZ * roomZ * 0.72;

  const stops: SpellingStop[] = [];
  let accumDist = 0;
  for (let i = 0; i < chars.length; i++) {
    const wx = Number((rotated[i].x + shiftX).toFixed(2));
    const wz = Number((rotated[i].z + shiftZ).toFixed(2));
    if (i > 0) {
      accumDist += Math.hypot(wx - stops[i - 1].x, wz - stops[i - 1].z);
    }
    stops.push({
      index: i,
      char: chars[i],
      letter: chars[i],
      color: LETTER_PALETTE[i % LETTER_PALETTE.length],
      x: wx,
      z: wz,
      rotY: 0,
      headingRotY: 0,
      distFromStart: accumDist,
      distAlongPath: accumDist,
    });
  }
  totalLength = accumDist;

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
  const fFx = -Math.sin(first.headingRotY);
  const fFz = -Math.cos(first.headingRotY);
  const lFx = -Math.sin(last.headingRotY);
  const lFz = -Math.cos(last.headingRotY);
  const speedMs = safeTotal / Math.max(1, chars.length * secondsPerLetter);
  const approachLead = Math.max(12, Math.min(18, spacing * 0.55));
  return {
    word,
    archetype,
    archetypeLabel: ARCHETYPE_LABELS[archetype] ?? 'Straight Lane',
    stops,
    letters: stops,
    startX: first.x - fFx * approachLead,
    startZ: first.z - fFz * approachLead,
    endX: last.x + lFx * 12,
    endZ: last.z + lFz * 12,
    totalLength: safeTotal,
    totalDriveDist: safeTotal,
    speedMs,
    secondsPerLetter,
    celebrateSec,
    corridorHalfWidth: 13.5,
    routeSeed,
  };
}
