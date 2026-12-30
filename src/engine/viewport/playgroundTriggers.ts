import type * as THREE from 'three';
import { parsePaintTunnelSpec } from '../../sim/colorTunnel.ts';
import { formatColoredVehicleName, pickRandomTunnelColor } from '../../sim/edu.ts';
import {
  checkColorSortMatch,
  GLOBAL_LANGUAGES,
  type GlobalLangCode,
} from '../../sim/studioPro.ts';
import type { SceneObject } from '../../sim/types.ts';
import { updateRigColor, type ModelRig } from '../models.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface PlaygroundTriggersDeps {
  tunnelCooldownMap: Map<string, number>;
  garageCooldownMap: Map<string, number>;
  trampolineCooldownMap: Map<string, number>;
  wobbleBridgeMap: Map<string, { hitAt: number; intensity: number }>;
  swingGateMap: Map<string, { angle: number; vel: number; cooldownUntil: number }>;
  trampolineBounceMap: Map<string, number>;
  actorAirHopMap: Map<string, { vy: number; yOff: number }>;
  dominoFallMap: Map<string, { hitAt: number; dir: 1 | -1; chainStep: number; nextTriggered: boolean }>;
  squashMap: Map<string, number>;
  getClockElapsed: () => number;
  getProps: () => SimulatorViewportProps;
  spawnBurst: (pos: THREE.Vector3, color: string, count: number) => void;
  triggerPartyEffects: (pos: THREE.Vector3, grand: boolean) => void;
}

export function createPlaygroundTriggers(deps: PlaygroundTriggersDeps) {
  const handleColorTunnelPass = (
    actorEntry: { rig: ModelRig; meta: SceneObject },
    tunnelEntry: { rig: ModelRig; meta: SceneObject },
  ) => {
    if (parsePaintTunnelSpec(tunnelEntry.meta.decalText)) return;
    const clockElapsed = deps.getClockElapsed();
    const cur = deps.getProps();
    const cdKey = `${actorEntry.meta.id}:${tunnelEntry.meta.id}`;
    const lastWash = deps.tunnelCooldownMap.get(cdKey) ?? -99;
    if (clockElapsed - lastWash < 3.6) return;
    const dist = actorEntry.rig.root.position.distanceTo(tunnelEntry.rig.root.position);
    if (dist > 4.4 * tunnelEntry.meta.scale) return;
    deps.tunnelCooldownMap.set(cdKey, clockElapsed);
    deps.squashMap.set(actorEntry.meta.id, 0.52);
    const nextCol = pickRandomTunnelColor(actorEntry.meta.color);
    actorEntry.meta.color = nextCol.hex;
    updateRigColor(actorEntry.rig, nextCol.hex);
    const activeLang: GlobalLangCode = cur.globalLang ?? (cur.spelling?.voiceLang === 'id' ? 'id' : 'en');
    const phrase = formatColoredVehicleName(
      actorEntry.meta.assetId,
      actorEntry.meta.name,
      nextCol.hex,
      activeLang === 'id' ? 'id' : 'en',
    );
    if (actorEntry.meta.isMainVehicle) {
      cur.audioEngine.playTunnelWashChime();
      cur.audioEngine.playColoredVehicleVoice(actorEntry.meta.assetId, nextCol.hex, phrase, activeLang);
      cur.onColorWash?.(actorEntry.meta.id, nextCol.hex, phrase);
    }
    deps.triggerPartyEffects(tunnelEntry.rig.root.position, false);
  };

  const handleColorGaragePass = (
    actorEntry: { rig: ModelRig; meta: SceneObject },
    garageEntry: { rig: ModelRig; meta: SceneObject },
  ) => {
    const clockElapsed = deps.getClockElapsed();
    const cur = deps.getProps();
    const cdKey = `${actorEntry.meta.id}:${garageEntry.meta.id}`;
    const lastSort = deps.garageCooldownMap.get(cdKey) ?? -99;
    if (clockElapsed - lastSort < 3.8) return;
    const dist = actorEntry.rig.root.position.distanceTo(garageEntry.rig.root.position);
    if (dist > 4.8 * garageEntry.meta.scale) return;
    deps.garageCooldownMap.set(cdKey, clockElapsed);
    deps.squashMap.set(actorEntry.meta.id, 0.6);
    const { matched, colorKey } = checkColorSortMatch(garageEntry.meta.color, actorEntry.meta.color);
    const activeLang: GlobalLangCode = cur.globalLang ?? 'en';
    const langDef = GLOBAL_LANGUAGES[activeLang];
    const colorLabel = langDef.colorNames[colorKey] ?? colorKey;
    const phrase = matched ? langDef.garageSortTemplate(colorLabel) : `${colorLabel}!`;
    if (actorEntry.meta.isMainVehicle) {
      if (matched) {
        cur.audioEngine.playGarageSuccessChime();
        deps.triggerPartyEffects(garageEntry.rig.root.position, true);
      } else {
        cur.audioEngine.playPop();
      }
      cur.audioEngine.playGarageSortVoice(colorKey, matched, phrase, activeLang);
      cur.onGarageSort?.(colorKey, matched, phrase);
    }
  };

  const triggerDominoHit = (
    domEntry: { rig: ModelRig; meta: SceneObject },
    dir: 1 | -1,
    chainStep: number,
  ) => {
    if (deps.dominoFallMap.has(domEntry.meta.id)) return;
    const cur = deps.getProps();
    deps.dominoFallMap.set(domEntry.meta.id, {
      hitAt: deps.getClockElapsed(),
      dir,
      chainStep,
      nextTriggered: false,
    });
    cur.audioEngine.playDominoClack(chainStep);
    deps.spawnBurst(domEntry.rig.root.position, domEntry.meta.color, 6);
    if (chainStep === 0) {
      cur.onPlaygroundEvent?.('DOMINO', `DOMINO ${domEntry.meta.decalText || '!'}`, domEntry.meta.color);
    }
  };

  const handlePlaygroundInteraction = (
    actorEntry: { rig: ModelRig; meta: SceneObject },
    otherEntry: { rig: ModelRig; meta: SceneObject },
    actorSpeed: number,
  ): boolean => {
    const clockElapsed = deps.getClockElapsed();
    const cur = deps.getProps();
    const aid = actorEntry.meta.id;
    const oid = otherEntry.meta.id;
    const assetId = otherEntry.meta.assetId;
    const dist = actorEntry.rig.root.position.distanceTo(otherEntry.rig.root.position);

    if (assetId === 'wobble_bridge') {
      if (dist < 6.2 * otherEntry.meta.scale) {
        const prev = deps.wobbleBridgeMap.get(oid);
        if (!prev || clockElapsed - prev.hitAt > 0.45) {
          deps.wobbleBridgeMap.set(oid, {
            hitAt: clockElapsed,
            intensity: Math.max(0.65, Math.min(1.6, Math.abs(actorSpeed) / 11)),
          });
        }
      }
      return true;
    }
    if (assetId === 'swing_gate') {
      if (dist < 3.8 * otherEntry.meta.scale) {
        const prev = deps.swingGateMap.get(oid);
        if (!prev || clockElapsed >= prev.cooldownUntil) {
          const fwdX = -Math.sin(actorEntry.rig.root.rotation.y);
          const fwdZ = -Math.cos(actorEntry.rig.root.rotation.y);
          const gateFwdX = -Math.sin(otherEntry.rig.root.rotation.y);
          const gateFwdZ = -Math.cos(otherEntry.rig.root.rotation.y);
          const sign = fwdX * gateFwdX + fwdZ * gateFwdZ >= 0 ? 1 : -1;
          deps.swingGateMap.set(oid, {
            angle: prev?.angle ?? 0,
            vel: sign * Math.max(7.5, Math.min(14, Math.abs(actorSpeed) * 0.9)),
            cooldownUntil: clockElapsed + 1.1,
          });
          cur.audioEngine.playSwingGateWhoosh();
          deps.spawnBurst(otherEntry.rig.root.position, '#ec4899', 8);
          cur.onPlaygroundEvent?.('GATE', 'SWING GATE!', '#ec4899');
        }
      }
      return true;
    }
    if (assetId === 'trampoline') {
      const cdKey = `${aid}:${oid}`;
      const lastJump = deps.trampolineCooldownMap.get(cdKey) ?? -99;
      if (dist < 3.0 * otherEntry.meta.scale && clockElapsed - lastJump > 1.25) {
        deps.trampolineCooldownMap.set(cdKey, clockElapsed);
        deps.trampolineBounceMap.set(oid, clockElapsed);
        deps.actorAirHopMap.set(aid, { vy: 15.5, yOff: Math.max(0.15, deps.actorAirHopMap.get(aid)?.yOff ?? 0) });
        deps.squashMap.set(aid, 0.72);
        cur.audioEngine.playTrampolineBoing();
        deps.spawnBurst(otherEntry.rig.root.position, '#facc15', 14);
        cur.onPlaygroundEvent?.('BOING', 'BOING! JUMP!', '#22c55e');
      }
      return true;
    }
    if (assetId === 'foam_car_wash') {
      return true;
    }
    if (assetId === 'domino_block') {
      if (!deps.dominoFallMap.has(oid) && dist < 2.5 * otherEntry.meta.scale) {
        const fwdX = -Math.sin(actorEntry.rig.root.rotation.y);
        const fwdZ = -Math.cos(actorEntry.rig.root.rotation.y);
        const domFwdX = -Math.sin(otherEntry.rig.root.rotation.y);
        const domFwdZ = -Math.cos(otherEntry.rig.root.rotation.y);
        const dir: 1 | -1 = fwdX * domFwdX + fwdZ * domFwdZ >= 0 ? 1 : -1;
        triggerDominoHit(otherEntry, dir, 0);
      }
      return true;
    }
    return false;
  };

  return {
    handleColorTunnelPass,
    handleColorGaragePass,
    triggerDominoHit,
    handlePlaygroundInteraction,
  };
}
