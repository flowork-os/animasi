import type { VClipAction } from '../../sim/vclip/types.ts';
import type { VClipStageAnchors } from '../../sim/vclip/pluginTypes.ts';
import type { VClipCharacterRig } from '../characters/index.ts';
import { applyDuoFase12Staging } from './duoFase12Staging.ts';
import { applyDuoFase13Staging } from './duoFase13Staging.ts';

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
  isMove = false,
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
    const yaw = isMove ? 0 : -Math.PI * 0.32;
    girlRig.root.rotation.set(0, yaw, 0);
    boyRig.root.rotation.set(0, yaw, 0);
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
    girlRig.root.position.set(ax - 0.28, sy, az);
    boyRig.root.position.set(ax + 0.28, sy, az);
    girlRig.root.rotation.set(0, 0, 0);
    boyRig.root.rotation.set(0, 0, 0);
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
  } else if (action === 'duo_watch_sunset') {
    girlRig.root.position.set(ax, sy, 0.28);
    boyRig.root.position.set(ax, sy, -0.28);
    girlRig.root.rotation.set(0, -Math.PI * 0.5, 0);
    boyRig.root.rotation.set(0, -Math.PI * 0.5, 0);
  } else if (action === 'duo_share_scarf' || action === 'duo_comfort') {
    girlRig.root.position.set(ax, sy, 0.42);
    boyRig.root.position.set(ax, sy, -0.42);
    girlRig.root.rotation.set(0, Math.PI, 0);
    boyRig.root.rotation.set(0, 0, 0);
  } else if (action === 'duo_picnic') {
    girlRig.root.position.set(ax, sy, 0.72);
    boyRig.root.position.set(ax, sy, -0.72);
    girlRig.root.rotation.set(0, Math.PI, 0);
    boyRig.root.rotation.set(0, 0, 0);
  } else if (action === 'duo_birthday') {
    girlRig.root.position.set(ax + 0.34, sy, 0.38);
    boyRig.root.position.set(ax + 0.34, sy, -0.38);
    girlRig.root.rotation.set(0, -Math.PI * 0.72, 0);
    boyRig.root.rotation.set(0, -Math.PI * 0.28, 0);
  } else if (action === 'duo_selfie') {
    girlRig.root.position.set(ax, sy, 0.24);
    boyRig.root.position.set(ax, sy, -0.24);
    girlRig.root.rotation.set(0, -Math.PI * 0.5, 0);
    boyRig.root.rotation.set(0, -Math.PI * 0.5, 0);
  } else if (action === 'duo_cafe_date') {
    girlRig.root.position.set(ax, sy, 0.66);
    boyRig.root.position.set(ax, sy, -0.66);
    girlRig.root.rotation.set(0, Math.PI, 0);
    boyRig.root.rotation.set(0, 0, 0);
  } else if (action === 'duo_duet_music' || action === 'duo_play_rain' || action === 'duo_happy_wave') {
    girlRig.root.position.set(ax, sy, 0.52);
    boyRig.root.position.set(ax, sy, -0.52);
    girlRig.root.rotation.set(0, -Math.PI * 0.38, 0);
    boyRig.root.rotation.set(0, -Math.PI * 0.38, 0);
  } else if (action === 'duo_rowboat') {
    const bob = Math.sin(timeSec * 1.4) * 0.025;
    boyRig.root.position.set(ax - 0.34, sy + bob + 0.06, 0);
    girlRig.root.position.set(ax + 0.42, sy + bob + 0.06, 0);
    boyRig.root.rotation.set(0, -Math.PI * 0.5, 0);
    girlRig.root.rotation.set(0, -Math.PI * 0.5, 0);
  } else if (action === 'duo_return_box' || action === 'duo_awkward_meet') {
    girlRig.root.position.set(ax, sy, 0.44);
    boyRig.root.position.set(ax, sy, -0.44);
    girlRig.root.rotation.set(0, Math.PI, 0);
    boyRig.root.rotation.set(0, 0, 0);
  } else if (action === 'duo_quiet_bench') {
    girlRig.root.position.set(sitX, sy, -0.08);
    boyRig.root.position.set(sitX, sy, -0.62);
    girlRig.root.rotation.set(0, -Math.PI * 0.5, 0);
    boyRig.root.rotation.set(0, -Math.PI * 0.5, 0);
  } else if (action === 'duo_chase_stay') {
    const step = Math.min(0.65, lt * 0.48);
    boyRig.root.position.set(ax, sy, -0.92 + step);
    girlRig.root.position.set(ax, sy, 0.52 + Math.min(0.35, lt * 0.2));
    boyRig.root.rotation.set(0, 0, 0);
    girlRig.root.rotation.set(0, 0, 0);
  } else if (action === 'duo_road_trip') {
    const vib = Math.sin(timeSec * 18) * 0.008;
    boyRig.root.position.set(ax - 0.14, sy + 0.18 + vib, -0.34);
    girlRig.root.position.set(ax - 0.14, sy + 0.18 + vib, 0.34);
    boyRig.root.rotation.set(0, -Math.PI * 0.5, 0);
    girlRig.root.rotation.set(0, -Math.PI * 0.5, 0);
  } else if (action === 'duo_amusement_park') {
    girlRig.root.position.set(ax, sy, 0.38);
    boyRig.root.position.set(ax, sy, -0.38);
    girlRig.root.rotation.set(0, -Math.PI * 0.72, 0);
    boyRig.root.rotation.set(0, -Math.PI * 0.28, 0);
  } else if (action === 'duo_jealous') {
    girlRig.root.position.set(ax, sy, 0.48);
    boyRig.root.position.set(ax, sy, -0.48);
    girlRig.root.rotation.set(0, Math.PI, 0);
    boyRig.root.rotation.set(0, 0, 0);
  } else if (action === 'duo_rail_lean') {
    girlRig.root.position.set(ax - 0.08, sy, 0.34);
    boyRig.root.position.set(ax - 0.08, sy, -0.34);
    girlRig.root.rotation.set(0, -Math.PI * 0.5, 0);
    boyRig.root.rotation.set(0, -Math.PI * 0.5, 0);
  } else if (applyDuoFase12Staging(action, anchors, timeSec, lt, girlRig, boyRig)) {
    return;
  } else if (applyDuoFase13Staging(action, anchors, girlRig, boyRig)) {
    return;
  } else if (action === 'duo_walk') {
    girlRig.root.position.set(ax - 0.34, sy, az);
    boyRig.root.position.set(ax + 0.34, sy, az);
    girlRig.root.rotation.set(0, 0, 0);
    boyRig.root.rotation.set(0, 0, 0);
  } else {
    const sep = action === 'duo_apart' ? 1.15 : 0.48;
    girlRig.root.position.set(ax, sy, sep * 0.52);
    boyRig.root.position.set(ax, sy, -sep * 0.52);
    girlRig.root.rotation.set(0, action === 'duo_apart' ? 0.35 : -Math.PI * 0.25, 0);
    boyRig.root.rotation.set(0, action === 'duo_apart' ? -Math.PI + 0.35 : -Math.PI * 0.25, 0);
  }
}
