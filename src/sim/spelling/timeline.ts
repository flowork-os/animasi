import type { SpellingLayout, SpellingTimelineState } from './typesAndLayout.ts';

function getApproachLen(layout: SpellingLayout): number {
  const stops = layout.letters ?? layout.stops;
  if (stops.length === 0) return 0;
  return Math.max(10, Math.hypot(stops[0].x - layout.startX, stops[0].z - layout.startZ));
}

export function sampleSpellingPath(
  layout: SpellingLayout,
  dist: number,
): { x: number; z: number; rotY: number; rotationY: number } {
  const stops = layout.letters ?? layout.stops;
  if (stops.length === 0) return { x: 0, z: 0, rotY: 0, rotationY: 0 };
  if (dist < 0) {
    const approachLen = getApproachLen(layout);
    const t = Math.max(0, Math.min(1, -dist / Math.max(0.001, approachLen)));
    const x = stops[0].x + (layout.startX - stops[0].x) * t;
    const z = stops[0].z + (layout.startZ - stops[0].z) * t;
    const yaw = Math.atan2(-(stops[0].x - layout.startX), -(stops[0].z - layout.startZ));
    return { x, z, rotY: yaw, rotationY: yaw };
  }
  if (stops.length === 1 || dist === 0) {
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
  const prevDist = idx > 0 ? stops[idx - 1].distFromStart : -getApproachLen(layout);
  const dist = prevDist + (targetStop.distFromStart - prevDist) * Math.max(0, Math.min(1, lp));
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
