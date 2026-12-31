import type { EduOrderedTarget } from '../../sim/adBillboards.ts';
import {
  ALPHABET_LETTERS,
  SHAPE_DEFS,
  normalizeAlphabetLetter,
  normalizeShapeKind,
} from '../../sim/pluggable.ts';
import type { SpellingLayout } from '../../sim/spelling.ts';
import type { SceneObject } from '../../sim/types.ts';
import type { SimulatorViewportProps } from './types.ts';

export function buildOrderedEduTargets(
  cur: SimulatorViewportProps,
  modeTag: string,
  isGuessSoundMode: boolean,
  activeSpellingLayout: SpellingLayout | null,
): EduOrderedTarget[] {
  if (modeTag === 'spell') {
    if (isGuessSoundMode && cur.guessSoundPlan) {
      return cur.guessSoundPlan.rounds.map((r) => ({
        id: `gs_stop_${r.roundIndex}`,
        x: r.adAnchorPos.x,
        z: r.adAnchorPos.z,
        label: r.winner.labelId,
        headingRotY: r.headingRotY,
      }));
    }
    if (cur.shadowQuizPlan && cur.shadowQuizPlan.rounds.length > 0) {
      return cur.shadowQuizPlan.rounds.map((r) => ({
        id: `sq_stop_${r.index}`,
        x: r.adAnchorPos.x,
        z: r.adAnchorPos.z,
        label: r.winner.labelId,
        headingRotY: r.headingRotY,
      }));
    }
    if (activeSpellingLayout && activeSpellingLayout.letters.length > 0) {
      return activeSpellingLayout.letters.map((l) => ({
        id: `spell_${l.index}_${l.letter}`,
        x: l.x,
        z: l.z,
        label: l.letter,
        headingRotY: l.headingRotY,
      }));
    }
    return cur.objects
      .filter((o) => o.visible !== false && o.assetId === 'letter_block')
      .map((o) => ({
        id: o.id,
        x: o.position.x,
        z: o.position.z,
        label: normalizeAlphabetLetter(o.decalText ?? o.name) ?? o.name,
      }));
  }

  if (modeTag === 'az') {
    return buildNearestAlphabetTargets(cur.objects);
  }

  if (modeTag === 'shapes') {
    return buildNearestShapeTargets(cur.objects);
  }

  if (modeTag === 'quiz') {
    return cur.objects
      .filter(
        (o) =>
          o.visible !== false &&
          (o.assetId === 'letter_block' ||
            o.assetId === 'number_block' ||
            o.assetId === 'shape_block' ||
            o.interaction === 'animal'),
      )
      .slice()
      .sort((a, b) => {
        const angA = Math.atan2(a.position.z, a.position.x);
        const angB = Math.atan2(b.position.z, b.position.x);
        if (Math.abs(angA - angB) > 1e-4) return angA - angB;
        return a.id.localeCompare(b.id);
      })
      .map((o) => ({ id: o.id, x: o.position.x, z: o.position.z, label: o.decalText ?? o.name }));
  }

  return [];
}

function buildNearestAlphabetTargets(objects: SceneObject[]): EduOrderedTarget[] {
  const blocks = objects.filter((o) => o.visible !== false && o.assetId === 'letter_block');
  const picked: EduOrderedTarget[] = [];
  const usedIds = new Set<string>();
  let curX = 0;
  let curZ = 0;
  for (const targetCh of ALPHABET_LETTERS) {
    const matches = blocks.filter(
      (b) => normalizeAlphabetLetter(b.decalText ?? b.name) === targetCh,
    );
    if (matches.length === 0) continue;
    matches.sort(
      (a, b) =>
        Math.hypot(a.position.x - curX, a.position.z - curZ) -
        Math.hypot(b.position.x - curX, b.position.z - curZ),
    );
    const chosen = matches[0];
    usedIds.add(chosen.id);
    picked.push({ id: chosen.id, x: chosen.position.x, z: chosen.position.z, label: targetCh });
    curX = chosen.position.x;
    curZ = chosen.position.z;
  }
  for (const extra of blocks) {
    if (usedIds.has(extra.id)) continue;
    picked.push({
      id: extra.id,
      x: extra.position.x,
      z: extra.position.z,
      label: normalizeAlphabetLetter(extra.decalText ?? extra.name) ?? extra.name,
    });
  }
  return picked;
}

function buildNearestShapeTargets(objects: SceneObject[]): EduOrderedTarget[] {
  const blocks = objects.filter((o) => o.visible !== false && o.assetId === 'shape_block');
  const picked: EduOrderedTarget[] = [];
  const usedIds = new Set<string>();
  let curX = 0;
  let curZ = 0;
  for (const def of SHAPE_DEFS) {
    const matches = blocks.filter((b) => normalizeShapeKind(b.decalText ?? b.name) === def.id);
    if (matches.length === 0) continue;
    matches.sort(
      (a, b) =>
        Math.hypot(a.position.x - curX, a.position.z - curZ) -
        Math.hypot(b.position.x - curX, b.position.z - curZ),
    );
    const chosen = matches[0];
    usedIds.add(chosen.id);
    picked.push({ id: chosen.id, x: chosen.position.x, z: chosen.position.z, label: def.labelEn });
    curX = chosen.position.x;
    curZ = chosen.position.z;
  }
  for (const extra of blocks) {
    if (usedIds.has(extra.id)) continue;
    picked.push({
      id: extra.id,
      x: extra.position.x,
      z: extra.position.z,
      label: extra.decalText ?? extra.name,
    });
  }
  return picked;
}
