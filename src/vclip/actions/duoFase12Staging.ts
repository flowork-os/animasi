import type { VClipAction } from '../../sim/vclip/types.ts';
import type { VClipStageAnchors } from '../../sim/vclip/pluginTypes.ts';
import type { VClipCharacterRig } from '../characters/index.ts';

/**
 * Deterministic 2-person blocking & riding elevation for all 34 Fase 12 duo actions.
 * Returns true if the action was handled.
 */
export function applyDuoFase12Staging(
  action: VClipAction,
  anchors: VClipStageAnchors,
  timeSec: number,
  lt: number,
  girlRig: VClipCharacterRig,
  boyRig: VClipCharacterRig,
): boolean {
  const ax = anchors.actorOrigin.x;
  const sy = anchors.sidewalkY;

  switch (action) {
    case 'duo_ferris_ride': {
      const ang = timeSec * 0.24;
      const gx = ax + Math.cos(ang) * 0.0;
      const gy = sy + 1.45 + Math.sin(ang) * 0.95;
      boyRig.root.position.set(gx - 0.14, gy, -0.34);
      girlRig.root.position.set(gx - 0.14, gy, 0.34);
      boyRig.root.rotation.set(0, -Math.PI * 0.5, 0);
      girlRig.root.rotation.set(0, -Math.PI * 0.5, 0);
      return true;
    }
    case 'duo_roller_coaster': {
      const wave = Math.sin(timeSec * 1.45);
      const gy = sy + 0.72 + wave * 0.38;
      const pitch = Math.cos(timeSec * 1.45) * 0.22;
      boyRig.root.position.set(ax, gy, -0.28);
      girlRig.root.position.set(ax, gy, 0.28);
      boyRig.root.rotation.set(pitch, -Math.PI * 0.5, 0);
      girlRig.root.rotation.set(pitch, -Math.PI * 0.5, 0);
      return true;
    }
    case 'duo_carousel': {
      const a = timeSec * 0.65;
      const b1 = Math.sin(timeSec * 2.6) * 0.14;
      const b2 = Math.sin(timeSec * 2.6 + Math.PI) * 0.14;
      boyRig.root.position.set(ax + Math.cos(a) * 0.92, sy + 0.44 + b1, Math.sin(a) * 0.92);
      girlRig.root.position.set(ax + Math.cos(a + Math.PI) * 0.92, sy + 0.44 + b2, Math.sin(a + Math.PI) * 0.92);
      boyRig.root.rotation.set(0, -a, 0);
      girlRig.root.rotation.set(0, -a - Math.PI, 0);
      return true;
    }
    case 'duo_hot_air_balloon': {
      const bob = Math.sin(timeSec * 0.85) * 0.16;
      boyRig.root.position.set(ax, sy + 1.05 + bob, -0.28);
      girlRig.root.position.set(ax, sy + 1.05 + bob, 0.28);
      boyRig.root.rotation.set(0, -Math.PI * 0.5, 0);
      girlRig.root.rotation.set(0, -Math.PI * 0.5, 0);
      return true;
    }
    case 'duo_tandem_bike': {
      const vib = Math.sin(timeSec * 10.4) * 0.012;
      // Bike group rotates PI so local -Z front faces world +Z (matching -Z road scroll); rotY=0 faces +Z
      boyRig.root.position.set(ax, sy + 0.14 + vib, 0.28);
      girlRig.root.position.set(ax, sy + 0.14 + vib, -0.48);
      boyRig.root.rotation.set(0, 0, 0);
      girlRig.root.rotation.set(0, 0, 0);
      return true;
    }
    case 'duo_ferry_deck': {
      const sway = Math.sin(timeSec * 0.9) * 0.03;
      boyRig.root.position.set(ax - 0.1, sy + 0.08 + sway, -0.34);
      girlRig.root.position.set(ax - 0.1, sy + 0.08 + sway, 0.34);
      boyRig.root.rotation.set(0, -Math.PI * 0.5, 0);
      girlRig.root.rotation.set(0, -Math.PI * 0.5, 0);
      return true;
    }
    case 'duo_fly_kite':
    case 'duo_night_market':
    case 'duo_karaoke':
    case 'duo_skating_pair':
      girlRig.root.position.set(ax, sy + (action === 'duo_skating_pair' ? 0.12 : 0), 0.44);
      boyRig.root.position.set(ax, sy + (action === 'duo_skating_pair' ? 0.12 : 0), -0.44);
      girlRig.root.rotation.set(0, -Math.PI * 0.38, 0);
      boyRig.root.rotation.set(0, -Math.PI * 0.38, 0);
      return true;
    case 'duo_snow_play':
    case 'duo_night_bbq':
      girlRig.root.position.set(ax, sy, 0.72);
      boyRig.root.position.set(ax, sy, -0.72);
      girlRig.root.rotation.set(0, Math.PI, 0);
      boyRig.root.rotation.set(0, 0, 0);
      return true;
    case 'duo_meteor_shower':
      girlRig.root.position.set(ax + 0.22, sy, 0.44);
      boyRig.root.position.set(ax + 0.22, sy, -0.44);
      girlRig.root.rotation.set(0, -Math.PI * 0.44, 0);
      boyRig.root.rotation.set(0, -Math.PI * 0.54, 0);
      return true;
    case 'duo_claw_machine':
    case 'duo_love_lock':
    case 'duo_wish_ribbon':
    case 'duo_release_lantern':
    case 'duo_release_balloon':
      girlRig.root.position.set(ax - 0.12, sy, 0.36);
      boyRig.root.position.set(ax - 0.12, sy, -0.36);
      girlRig.root.rotation.set(0, -Math.PI * 0.48, 0);
      boyRig.root.rotation.set(0, -Math.PI * 0.48, 0);
      return true;
    case 'duo_share_earphone':
    case 'duo_wipe_rain':
    case 'duo_share_jacket':
    case 'duo_pinky_promise':
      girlRig.root.position.set(ax, sy, 0.28);
      boyRig.root.position.set(ax, sy, -0.28);
      girlRig.root.rotation.set(0, Math.PI * 0.92, 0);
      boyRig.root.rotation.set(0, 0.08, 0);
      return true;
    case 'duo_string_dance': {
      const turn = Math.sin(timeSec * 0.75) * 0.42;
      girlRig.root.position.set(ax, sy, 0.24);
      boyRig.root.position.set(ax, sy, -0.24);
      girlRig.root.rotation.set(0, Math.PI + turn, 0);
      boyRig.root.rotation.set(0, turn, 0);
      return true;
    }
    case 'duo_draw_sand':
      girlRig.root.position.set(ax - 0.12, sy, 0.36);
      boyRig.root.position.set(ax - 0.12, sy, -0.36);
      girlRig.root.rotation.set(0, -Math.PI * 0.6, 0);
      boyRig.root.rotation.set(0, -Math.PI * 0.4, 0);
      return true;
    case 'duo_grab_hand': {
      const drift = Math.min(0.45, lt * 0.35);
      boyRig.root.position.set(ax, sy, -0.32);
      girlRig.root.position.set(ax, sy, 0.32 + drift);
      boyRig.root.rotation.set(0, 0, 0);
      girlRig.root.rotation.set(0, Math.PI - 0.25, 0);
      return true;
    }
    case 'duo_throw_ring':
    case 'duo_rain_argue':
    case 'duo_pull_train':
      girlRig.root.position.set(ax, sy, 0.56);
      boyRig.root.position.set(ax, sy, -0.56);
      girlRig.root.rotation.set(0, Math.PI, 0);
      boyRig.root.rotation.set(0, 0, 0);
      return true;
    case 'duo_door_apart':
      girlRig.root.position.set(ax + 0.56, sy, 0.18);
      boyRig.root.position.set(ax - 0.56, sy, -0.18);
      girlRig.root.rotation.set(0, -Math.PI * 0.5, 0);
      boyRig.root.rotation.set(0, Math.PI * 0.5, 0);
      return true;
    case 'duo_brush_past': {
      const walk = Math.min(1.0, lt * 0.85);
      girlRig.root.position.set(ax + 0.18, sy, -0.6 + walk * 1.2);
      boyRig.root.position.set(ax - 0.18, sy, 0.6 - walk * 1.2);
      girlRig.root.rotation.set(0, 0, 0);
      boyRig.root.rotation.set(0, Math.PI, 0);
      return true;
    }
    case 'duo_turn_off_light': {
      const away = Math.min(1.4, Math.max(0, (lt - 1.1) * 0.72));
      boyRig.root.position.set(ax, sy, -0.34);
      girlRig.root.position.set(ax, sy, 0.34 + away);
      boyRig.root.rotation.set(0, 0, 0);
      girlRig.root.rotation.set(0, 0, 0);
      return true;
    }
    case 'duo_walk_gate':
      boyRig.root.position.set(ax - 0.25, sy, -0.38);
      girlRig.root.position.set(ax + 0.25, sy, 0.38);
      boyRig.root.rotation.set(0, -Math.PI * 0.5, 0);
      girlRig.root.rotation.set(0, Math.PI * 0.5, 0);
      return true;
    case 'duo_stairs_rest':
      boyRig.root.position.set(ax, sy + 0.22, -0.36);
      girlRig.root.position.set(ax, sy + 0.22, 0.36);
      boyRig.root.rotation.set(0, -Math.PI * 0.5, 0);
      girlRig.root.rotation.set(0, -Math.PI * 0.5, 0);
      return true;
    case 'duo_back_lean':
      girlRig.root.position.set(ax, sy, 0.19);
      boyRig.root.position.set(ax, sy, -0.19);
      girlRig.root.rotation.set(0, 0, 0);
      boyRig.root.rotation.set(0, Math.PI, 0);
      return true;
    default:
      return false;
  }
}
