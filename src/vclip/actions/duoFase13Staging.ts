import type { VClipAction } from '../../sim/vclip/types.ts';
import type { VClipStageAnchors } from '../../sim/vclip/pluginTypes.ts';
import type { VClipCharacterRig } from '../characters/index.ts';

/**
 * Deterministic 2-person blocking for the 4 Fase 13 music-reactive duo scenes.
 */
export function applyDuoFase13Staging(
  action: VClipAction,
  anchors: VClipStageAnchors,
  girlRig: VClipCharacterRig,
  boyRig: VClipCharacterRig,
): boolean {
  const ax = anchors.actorOrigin.x;
  const sy = anchors.sidewalkY;
  switch (action) {
    case 'duo_club_dance':
      girlRig.root.position.set(ax, sy, 0.44);
      boyRig.root.position.set(ax, sy, -0.44);
      girlRig.root.rotation.set(0, -Math.PI * 0.65, 0);
      boyRig.root.rotation.set(0, -Math.PI * 0.35, 0);
      return true;
    case 'duo_concert_crowd':
      girlRig.root.position.set(ax, sy, 0.38);
      boyRig.root.position.set(ax, sy, -0.38);
      girlRig.root.rotation.set(0, -Math.PI * 0.5, 0);
      boyRig.root.rotation.set(0, -Math.PI * 0.5, 0);
      return true;
    case 'duo_stage_spotlight':
      girlRig.root.position.set(ax, sy, 0.56);
      boyRig.root.position.set(ax, sy, -0.56);
      girlRig.root.rotation.set(0, -Math.PI * 0.32, 0);
      boyRig.root.rotation.set(0, -Math.PI * 0.68, 0);
      return true;
    case 'duo_band_jam':
      girlRig.root.position.set(ax + 0.2, sy, 0.52);
      boyRig.root.position.set(ax - 0.15, sy, -0.58);
      girlRig.root.rotation.set(0, -Math.PI * 0.42, 0);
      boyRig.root.rotation.set(0, -Math.PI * 0.5, 0);
      return true;
    default:
      return false;
  }
}
