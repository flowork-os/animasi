import type { VClipAction } from '../../sim/vclip/types.ts';
import type { VClipStageAnchors } from '../../sim/vclip/pluginTypes.ts';
import type { VClipCharacterRig } from '../characters/index.ts';

/**
 * Deterministic 2-person blocking & spacing for all memory_duo / duo cast scenes.
 */
export function applyDuoCharacterStaging(
  action: VClipAction,
  isSit: boolean,
  isDuoActive: boolean,
  sitX: number,
  anchors: VClipStageAnchors,
  timeSec: number,
  girlRig: VClipCharacterRig,
  boyRig: VClipCharacterRig,
  localSec?: number,
): void {
  const ax = anchors.actorOrigin.x;
  const sy = anchors.sidewalkY;
  const az = anchors.actorOrigin.z;
  const lt = Math.max(0, localSec ?? timeSec);

  if (action === 'duo_back_to_back') {
    girlRig.root.position.set(sitX, sy, -0.02);
    boyRig.root.position.set(sitX, sy, -0.68);
    girlRig.root.rotation.set(0, 0.25, 0);
    boyRig.root.rotation.set(0, Math.PI - 0.25, 0);
    return;
  }
  if (isSit) {
    const gap = action === 'duo_cinema' ? 0.34 : 0.43;
    girlRig.root.position.set(sitX, sy, isDuoActive ? -0.35 + gap : -0.35);
    boyRig.root.position.set(sitX, sy, isDuoActive ? -0.35 - gap : -0.35);
    girlRig.root.rotation.set(0, -Math.PI * 0.5, 0);
    boyRig.root.rotation.set(0, -Math.PI * 0.5, 0);
    return;
  }
  if (!isDuoActive) {
    girlRig.root.position.set(ax, sy, az);
    boyRig.root.position.set(ax, sy, az);
    girlRig.root.rotation.set(0, -Math.PI * 0.32, 0);
    boyRig.root.rotation.set(0, -Math.PI * 0.32, 0);
    return;
  }
  if (action === 'duo_argue') {
    girlRig.root.position.set(ax, sy, 0.46);
    boyRig.root.position.set(ax, sy, -0.46);
    girlRig.root.rotation.set(0, Math.PI, 0);
    boyRig.root.rotation.set(0, 0, 0);
  } else if (action === 'duo_hug') {
    girlRig.root.position.set(ax, sy, 0.14);
    boyRig.root.position.set(ax, sy, -0.14);
    girlRig.root.rotation.set(0, Math.PI, 0);
    boyRig.root.rotation.set(0, 0, 0);
  } else if (action === 'duo_walk_away') {
    const drift = Math.min(2.6, Math.min(lt, 4.8) * 0.52);
    girlRig.root.position.set(ax, sy, 0.36);
    boyRig.root.position.set(ax, sy, -0.36 - drift);
    girlRig.root.rotation.set(0, Math.PI, 0);
    boyRig.root.rotation.set(0, Math.PI, 0);
  } else if (action === 'duo_wave_goodbye') {
    girlRig.root.position.set(ax, sy, 0.85);
    boyRig.root.position.set(ax, sy, -0.85);
    girlRig.root.rotation.set(0, Math.PI, 0);
    boyRig.root.rotation.set(0, 0, 0);
  } else if (action === 'duo_umbrella' || action === 'duo_hold_hands') {
    girlRig.root.position.set(ax, sy, 0.26);
    boyRig.root.position.set(ax, sy, -0.26);
    girlRig.root.rotation.set(0, -Math.PI * 0.25, 0);
    boyRig.root.rotation.set(0, -Math.PI * 0.25, 0);
  } else if (action === 'duo_horse_ride') {
    const gallop = Math.sin(timeSec * 5.2) * 0.045;
    boyRig.root.position.set(ax - 0.16, sy + 0.48 + gallop, 0.02);
    girlRig.root.position.set(ax + 0.24, sy + 0.50 + gallop, 0.02);
    boyRig.root.rotation.set(0, -Math.PI * 0.5, 0);
    girlRig.root.rotation.set(0, -Math.PI * 0.5, 0);
  } else if (action === 'duo_motor_ride') {
    const vib = Math.sin(timeSec * 22) * 0.008;
    boyRig.root.position.set(ax - 0.02, sy + 0.32 + vib, 0.02);
    girlRig.root.position.set(ax + 0.36, sy + 0.35 + vib, 0.02);
    boyRig.root.rotation.set(0, -Math.PI * 0.5, 0);
    girlRig.root.rotation.set(0, -Math.PI * 0.5, 0);
  } else if (action === 'duo_campfire') {
    girlRig.root.position.set(ax, sy, 0.88);
    boyRig.root.position.set(ax, sy, -0.88);
    girlRig.root.rotation.set(0, Math.PI, 0);
    boyRig.root.rotation.set(0, 0, 0);
  } else if (action === 'duo_slow_dance') {
    const turn = Math.sin(timeSec * 0.55) * 0.38;
    girlRig.root.position.set(ax, sy, 0.22);
    boyRig.root.position.set(ax, sy, -0.22);
    girlRig.root.rotation.set(0, Math.PI + turn, 0);
    boyRig.root.rotation.set(0, turn, 0);
  } else if (action === 'duo_give_flower' || action === 'duo_make_up') {
    girlRig.root.position.set(ax, sy, 0.42);
    boyRig.root.position.set(ax, sy, -0.42);
    girlRig.root.rotation.set(0, Math.PI, 0);
    boyRig.root.rotation.set(0, 0, 0);
  } else if (action === 'duo_stargaze') {
    girlRig.root.position.set(sitX, sy, -0.08);
    boyRig.root.position.set(sitX, sy, -0.62);
    girlRig.root.rotation.set(0, -Math.PI * 0.5, 0);
    boyRig.root.rotation.set(0, -Math.PI * 0.5, 0);
  } else {
    const sep = action === 'duo_apart' ? 1.15 : 0.48;
    girlRig.root.position.set(ax, sy, sep * 0.52);
    boyRig.root.position.set(ax, sy, -sep * 0.52);
    girlRig.root.rotation.set(0, action === 'duo_apart' ? 0.35 : -Math.PI * 0.25, 0);
    boyRig.root.rotation.set(0, action === 'duo_apart' ? -Math.PI + 0.35 : -Math.PI * 0.25, 0);
  }
}
