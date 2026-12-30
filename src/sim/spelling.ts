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
  archetype: SpellingRouteArchetype = 'straight',
  spacing = 12,
  secondsPerLetter = 4.2,
  celebrateSec = 2.8,
): SpellingLayout {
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

export function sampleSpellingPath(
  layout: SpellingLayout,
  dist: number,
): { x: number; z: number; rotY: number; rotationY: number } {
  const stops = layout.letters ?? layout.stops;
  if (stops.length === 0) return { x: 0, z: 0, rotY: 0, rotationY: 0 };
  if (stops.length === 1 || dist <= 0) {
    return { x: stops[0].x, z: stops[0].z, rotY: stops[0].rotY, rotationY: stops[0].rotY };
  }
  const last = stops[stops.length - 1];
  if (dist >= last.distFromStart) {
    return { x: last.x, z: last.z, rotY: last.rotY, rotationY: last.rotY };
  }
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (dist <= b.distFromStart) {
      const span = Math.max(0.001, b.distFromStart - a.distFromStart);
      const t = Math.max(0, Math.min(1, (dist - a.distFromStart) / span));
      const yaw = Math.atan2(-(b.x - a.x), -(b.z - a.z));
      return {
        x: a.x + (b.x - a.x) * t,
        z: a.z + (b.z - a.z) * t,
        rotY: yaw,
        rotationY: yaw,
      };
    }
  }
  return { x: last.x, z: last.z, rotY: last.rotY, rotationY: last.rotY };
}

export function computeSpellingTimeline(
  layout: SpellingLayout,
  elapsedSec: number,
  secondsPerLetter?: number,
  celebrateSec?: number,
): SpellingTimelineState {
  const stops = layout.letters ?? layout.stops;
  const count = Math.max(1, stops.length);
  const per = Math.max(1.2, secondsPerLetter ?? layout.secondsPerLetter ?? 4.2);
  const cel = Math.max(1.0, celebrateSec ?? layout.celebrateSec ?? 2.8);
  const wordDur = count * per;
  if (elapsedSec >= wordDur + cel) {
    return {
      letterIndex: count - 1,
      nextLetterIndex: count - 1,
      hitCount: count,
      secToNextLetter: 0,
      letterProgress: 1,
      phase: 'celebrating',
      targetDist: layout.totalLength,
      driveDist: layout.totalDriveDist,
      zoomFactor: 0.4,
      finishedWord: true,
      progress: 1,
      activeChar: layout.word,
    };
  }
  if (elapsedSec >= wordDur) {
    return {
      letterIndex: count - 1,
      nextLetterIndex: count - 1,
      hitCount: count,
      secToNextLetter: 0,
      letterProgress: 1,
      phase: 'celebrating',
      targetDist: layout.totalLength,
      driveDist: layout.totalDriveDist,
      zoomFactor: 0.55,
      finishedWord: false,
      progress: 1,
      activeChar: layout.word,
    };
  }
  const idx = Math.min(count - 1, Math.floor(elapsedSec / per));
  const lp = (elapsedSec % per) / per;
  const secToNext = Math.max(0, per - (elapsedSec % per));
  const targetStop = stops[idx];
  const prevDist = idx > 0 ? stops[idx - 1].distFromStart : 0;
  const dist = prevDist + (targetStop.distFromStart - prevDist) * Math.min(1, lp * 1.15);
  return {
    letterIndex: idx,
    nextLetterIndex: idx,
    hitCount: idx,
    secToNextLetter: secToNext,
    letterProgress: lp,
    phase: lp < 0.25 ? 'approach' : 'driving',
    targetDist: dist,
    driveDist: dist,
    zoomFactor: lp > 0.72 ? 0.35 : 0,
    finishedWord: false,
    progress: elapsedSec / wordDur,
    activeChar: targetStop.char,
  };
}

export function isPointInSpellingCorridor(
  xOrLayout: number | SpellingLayout,
  zOrX: number,
  layoutOrZ: SpellingLayout | number,
  margin = 0,
): boolean {
  const layout = typeof xOrLayout === 'object' ? xOrLayout : (layoutOrZ as SpellingLayout);
  const x = typeof xOrLayout === 'object' ? zOrX : xOrLayout;
  const z = typeof xOrLayout === 'object' ? (layoutOrZ as number) : zOrX;
  const hw = layout.corridorHalfWidth + margin;
  return (layout.letters ?? layout.stops).some(
    (s) => Math.abs(x - s.x) <= hw && Math.abs(z - s.z) <= 10 + margin,
  );
}
