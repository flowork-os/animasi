import type { SceneObject, SpellingCinematicShot, Waypoint } from '../types.ts';
import {
  ALPHABET_LETTERS,
  normalizeAlphabetLetter,
  normalizeShapeKind,
  SHAPE_DEFS,
} from '../pluggable.ts';
import { getAnimalEduInfo, normalizeNumberValue } from './catalog.ts';
import { parseCustomAzTourInput } from '../tourMoments/azCustom.ts';

export function buildAutoTourWaypoints(
  objects: SceneObject[],
  kind: 'az' | 'shapes',
  startPos?: { x: number; z: number },
  customAzInput?: string,
): { waypoints: Waypoint[]; visitedLabels: string[]; customWords?: string[] } {
  const waypoints: Waypoint[] = [];
  const visitedLabels: string[] = [];
  let curX = startPos?.x ?? 0;
  let curZ = startPos?.z ?? 0;

  const pickSpreadMatch = (matches: SceneObject[], fallbackX: number, fallbackZ: number): SceneObject => {
    const minSpread = 42;
    const spreadOut = matches.filter((m) => Math.hypot(m.position.x - fallbackX, m.position.z - fallbackZ) >= minSpread);
    const pool = spreadOut.length > 0 ? spreadOut : matches;
    pool.sort((a, b) => {
      const da = Math.hypot(a.position.x - fallbackX, a.position.z - fallbackZ);
      const db = Math.hypot(b.position.x - fallbackX, b.position.z - fallbackZ);
      const distCenterA = Math.hypot(a.position.x, a.position.z);
      const distCenterB = Math.hypot(b.position.x, b.position.z);
      // Prefer moderate-to-wide map routes that avoid staying huddled at (0,0)
      return (da - distCenterA * 0.25) - (db - distCenterB * 0.25);
    });
    return pool[0];
  };

  if (kind === 'az') {
    const blocks = objects.filter((o) => o.visible && o.assetId === 'letter_block');
    const parsed = parseCustomAzTourInput(customAzInput);
    const targetLetters = parsed.mode === 'custom'
      ? parsed.steps.map((s) => s.letter)
      : [...ALPHABET_LETTERS];

    const usedIds = new Set<string>();
    for (let i = 0; i < targetLetters.length; i++) {
      const targetCh = targetLetters[i];
      const matches = blocks.filter((b) => normalizeAlphabetLetter(b.decalText ?? b.name) === targetCh);
      if (matches.length > 0) {
        const fresh = matches.filter((m) => !usedIds.has(m.id));
        const chosen = pickSpreadMatch(fresh.length > 0 ? fresh : matches, curX, curZ);
        usedIds.add(chosen.id);
        waypoints.push({ x: chosen.position.x, y: chosen.position.y, z: chosen.position.z });
        visitedLabels.push(targetCh);
        curX = chosen.position.x; curZ = chosen.position.z;
      } else if (parsed.mode === 'custom' && blocks.length > 0) {
        // Fallback so a custom word never silently drops letters on smaller maps
        const fallback = pickSpreadMatch(blocks, curX, curZ);
        waypoints.push({ x: fallback.position.x, y: fallback.position.y, z: fallback.position.z });
        visitedLabels.push(targetCh);
        curX = fallback.position.x; curZ = fallback.position.z;
      }
    }
    return { waypoints, visitedLabels, customWords: parsed.words };
  } else {
    const blocks = objects.filter((o) => o.visible && o.assetId === 'shape_block');
    for (const def of SHAPE_DEFS) {
      const matches = blocks.filter((b) => normalizeShapeKind(b.decalText ?? b.name) === def.id);
      if (matches.length === 0) continue;
      const chosen = pickSpreadMatch(matches, curX, curZ);
      waypoints.push({ x: chosen.position.x, y: chosen.position.y, z: chosen.position.z });
      visitedLabels.push(def.labelEn);
      curX = chosen.position.x; curZ = chosen.position.z;
    }
  }
  return { waypoints, visitedLabels };
}

export interface QuizCandidate {
  objectId: string;
  kind: 'letter' | 'number' | 'shape' | 'animal';
  promptEn: string;
  promptId: string;
  label: string;
  color: string;
}

export function buildQuizCandidates(objects: SceneObject[]): QuizCandidate[] {
  const out: QuizCandidate[] = [];
  for (const o of objects) {
    if (!o.visible) continue;
    if (o.assetId === 'letter_block') {
      const ch = normalizeAlphabetLetter(o.decalText ?? o.name);
      out.push({ objectId: o.id, kind: 'letter', promptEn: `Find Letter ${ch}!`, promptId: `Cari Huruf ${ch}!`, label: ch, color: o.color });
    } else if (o.assetId === 'number_block') {
      const n = normalizeNumberValue(o.decalText ?? o.name);
      out.push({ objectId: o.id, kind: 'number', promptEn: `Find Number ${n}!`, promptId: `Cari Angka ${n}!`, label: `${n}`, color: o.color });
    } else if (o.assetId === 'shape_block') {
      const kind = normalizeShapeKind(o.decalText ?? o.name);
      const def = SHAPE_DEFS.find((d) => d.id === kind) ?? SHAPE_DEFS[0];
      out.push({ objectId: o.id, kind: 'shape', promptEn: `Where is the ${def.labelEn}?`, promptId: `Mana ${def.labelId}?`, label: def.labelEn, color: o.color });
    } else if (o.interaction === 'animal') {
      const ani = getAnimalEduInfo(o.assetId);
      if (ani) out.push({ objectId: o.id, kind: 'animal', promptEn: `Find the ${ani.labelEn}!`, promptId: `Cari ${ani.labelId}!`, label: ani.labelEn, color: ani.badgeColor });
    }
  }
  return out;
}

export interface QuizPickOptions {
  minDistM?: number;
  maxDistM?: number;
  preferObjectIds?: ReadonlySet<string>;
  avoidObjectIds?: ReadonlySet<string>;
}

export function pickQuizTarget(
  objects: SceneObject[],
  excludeObjectId?: string | null,
  anchorPos?: { x: number; z: number },
  rng: () => number = Math.random,
  options?: QuizPickOptions,
): QuizCandidate | null {
  const all = buildQuizCandidates(objects);
  if (all.length === 0) return null;
  let pool = all.filter((c) => c.objectId !== excludeObjectId);
  if (pool.length === 0) pool = all;

  const objMap = anchorPos ? new Map(objects.map((o) => [o.id, o])) : null;
  const distFromAnchor = (c: QuizCandidate): number => {
    if (!anchorPos || !objMap) return Infinity;
    const obj = objMap.get(c.objectId);
    return obj ? Math.hypot(obj.position.x - anchorPos.x, obj.position.z - anchorPos.z) : Infinity;
  };

  if (options?.preferObjectIds && options.preferObjectIds.size > 0) {
    const preferred = pool.filter((c) => options.preferObjectIds!.has(c.objectId));
    if (preferred.length > 0) pool = preferred;
  } else if (options?.avoidObjectIds && options.avoidObjectIds.size > 0) {
    const nonBillboard = pool.filter((c) => !options.avoidObjectIds!.has(c.objectId));
    if (nonBillboard.length > 0) pool = nonBillboard;
  }

  if (anchorPos) {
    const minDist = options?.minDistM ?? 0;
    const maxDist = options?.maxDistM ?? 145;
    if (minDist > 0) {
      const band = pool.filter((c) => { const d = distFromAnchor(c); return d >= minDist && d <= maxDist; });
      if (band.length > 0) pool = band;
      else {
        const farEnough = pool.filter((c) => distFromAnchor(c) >= minDist);
        if (farEnough.length > 0) pool = farEnough;
      }
    } else {
      const nearby = pool.filter((c) => distFromAnchor(c) < 85);
      if (nearby.length >= 4) pool = nearby;
    }
  }

  return pool[Math.floor(Math.max(0, Math.min(0.9999, rng())) * pool.length)];
}

export const SPELLING_CAMERA_SHOTS: SpellingCinematicShot[] = ['follow', 'side_sweep', 'low_hero', 'high_arc'];

export function pickSpellingCameraShot(wordIndex: number): SpellingCinematicShot {
  return SPELLING_CAMERA_SHOTS[Math.abs(Math.floor(wordIndex)) % SPELLING_CAMERA_SHOTS.length];
}

export interface QuizSeekStep {
  x: number;
  z: number;
  yaw: number;
  speed: number;
  arrived: boolean;
  dirX: number;
  dirZ: number;
}

export function stepQuizAutoSeek(params: {
  runnerX: number; runnerZ: number; runnerYaw: number;
  targetX: number; targetZ: number;
  hitRadius: number; cruiseSpeed: number;
  dt: number; clockSec: number;
}): QuizSeekStep {
  const { runnerX, runnerZ, runnerYaw, targetX, targetZ, hitRadius, cruiseSpeed, dt, clockSec } = params;
  const dx = targetX - runnerX, dz = targetZ - runnerZ;
  const dist = Math.hypot(dx, dz), safeDist = Math.max(0.0001, dist);
  const dirX = dx / safeDist, dirZ = dz / safeDist;
  if (dist <= hitRadius) return { x: runnerX, z: runnerZ, yaw: runnerYaw, speed: 0, arrived: true, dirX, dirZ };

  const desiredYaw = Math.atan2(-dx, -dz) + Math.sin(clockSec * 1.6) * (dist > 14 ? 0.24 : 0);
  const deltaYaw = Math.atan2(Math.sin(desiredYaw - runnerYaw), Math.cos(desiredYaw - runnerYaw));
  const nextYaw = runnerYaw + deltaYaw * Math.min(1, dt * 4.5);
  const moveSpd = Math.min(cruiseSpeed, Math.max(5.5, dist * 1.6));
  const stepDist = Math.min(dist, moveSpd * dt);
  const nextX = runnerX + (-Math.sin(nextYaw)) * stepDist;
  const nextZ = runnerZ + (-Math.cos(nextYaw)) * stepDist;
  return { x: nextX, z: nextZ, yaw: nextYaw, speed: moveSpd, arrived: Math.hypot(targetX - nextX, targetZ - nextZ) <= hitRadius * 1.02, dirX, dirZ };
}
