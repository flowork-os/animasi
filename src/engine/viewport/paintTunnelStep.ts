import * as THREE from 'three';
import { updatePaintBoothColor } from '../../props/facilities/color_tunnel/model.ts';
import {
  BUILTIN_COLOR_TUNNEL_PALETTE,
  buildColorExitPhrase,
  computeTunnelSprayProgress,
  formatPaintTunnelDecal,
  pickNextBoothColor,
  resolveActiveColorList,
  type BoothCycleState,
  type PaintTunnelSpec,
} from '../../sim/colorTunnel.ts';
import type { SceneObject } from '../../sim/types.ts';
import { updateRigColor, type ModelRig } from '../models.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { ActiveBoothCameraInfo } from './playCameraStep.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface PaintTunnelEntry {
  id: string;
  spec: PaintTunnelSpec;
  entry: { rig: ModelRig; meta: SceneObject };
}

export interface PaintTunnelStepDeps {
  rigMap: Map<string, SceneRigEntry>;
  brokenSet: Set<string>;
  paintTunnelStateMap: Map<string, BoothCycleState>;
  boothCooldownMap: Map<string, number>;
  activePaintTunnelIds: Set<string>;
  squashMap: Map<string, number>;
  realisticVfx: RealisticVfxSystem;
  spawnBurst: (origin: THREE.Vector3, colorHex: string, count: number) => void;
}

export function stepPaintTunnels(
  deps: PaintTunnelStepDeps,
  cur: SimulatorViewportProps,
  paintTunnels: PaintTunnelEntry[],
  dt: number,
  clockElapsed: number,
): ActiveBoothCameraInfo | null {
  let activeBoothCameraInfo: ActiveBoothCameraInfo | null = null;
  if (paintTunnels.length === 0) return activeBoothCameraInfo;

  const ctCfg = cur.colorTunnelSettings;
  const sprayIntensity = Math.max(0.5, Math.min(2.0, ctCfg?.sprayIntensity ?? 1.35));
  const washDurationSec = Math.max(1.2, Math.min(4.5, ctCfg?.washDurationSec ?? 2.3));
  const zoomDurationSec = Math.max(1.5, Math.min(4.5, ctCfg?.zoomDurationSec ?? 2.6));
  const activeLang = ctCfg?.voiceLang ?? (cur.globalLang === 'id' ? 'id' : 'en');
  const phraseStyle = ctCfg?.phraseStyle ?? 'color';
  const preferTts = Boolean(ctCfg?.preferTts);
  const isSingleBooth = paintTunnels.length === 1;

  deps.rigMap.forEach((actor, aid) => {
    if (
      !actor.rig.root.visible ||
      deps.brokenSet.has(aid) ||
      (actor.meta.interaction !== 'vehicle' && actor.meta.interaction !== 'aircraft' && actor.meta.interaction !== 'character')
    ) {
      return;
    }
    const ap = actor.rig.root.position;
    const isPrimaryOrEdu = Boolean(
      actor.meta.isMainVehicle ||
      aid.startsWith('paint_car') ||
      (cur.spelling?.tourActorId && aid === cur.spelling.tourActorId) ||
      (ctCfg?.active && actor.meta.waypoints.length >= 2),
    );

    for (const pt of paintTunnels) {
      const tp = pt.entry.rig.root.position;
      const sc = pt.entry.meta.scale || 1;
      const stateKey = `${aid}:${pt.id}`;
      const pass = computeTunnelSprayProgress(
        ap.x,
        ap.z,
        tp.x,
        tp.z,
        pt.entry.meta.rotationY ?? 0,
        4.3 * sc,
        5.3 * sc,
      );
      let st = deps.paintTunnelStateMap.get(stateKey);
      const lastExitAt = deps.boothCooldownMap.get(stateKey) ?? -100;

      if (!st || st.phase === 'driving') {
        const centeredInBooth = Math.abs(pass.localZ) < 2.85 * sc && Math.abs(pass.localX) < 3.95 * sc;
        if (centeredInBooth && clockElapsed - lastExitAt > 4.5) {
          const palette = ctCfg ? resolveActiveColorList(ctCfg) : BUILTIN_COLOR_TUNNEL_PALETTE;
          const curIdx = Math.max(0, palette.findIndex((c) => c.hex.toLowerCase() === pt.spec.hex.toLowerCase()));
          st = {
            phase: 'washing',
            phaseStartedAt: clockElapsed,
            painted: false,
            colorIndex: curIdx,
            activeSpec: pt.spec,
            lastSprayAt: -10,
            lastExitAt,
            travelDir: pass.localZ >= 0 ? -1 : 1,
          };
          deps.paintTunnelStateMap.set(stateKey, st);
          if (isPrimaryOrEdu) cur.audioEngine.playPaintSpraySound(sprayIntensity);
        }
        if (!st || st.phase === 'driving') continue;
      }

      if (st.phase === 'washing') {
        deps.activePaintTunnelIds.add(pt.id);
        if (isPrimaryOrEdu) {
          activeBoothCameraInfo = {
            actorId: aid,
            phase: 'washing',
            boothPos: tp.clone(),
            boothRotY: pt.entry.meta.rotationY ?? 0,
            boothScale: sc,
          };
        }
        const elapsed = clockElapsed - st.phaseStartedAt;
        if (clockElapsed - st.lastSprayAt > Math.max(0.055, 0.11 / sprayIntensity)) {
          st.lastSprayAt = clockElapsed;
          const sprayOrigin = new THREE.Vector3(ap.x, ap.y + 1.55 * actor.meta.scale, ap.z);
          deps.spawnBurst(sprayOrigin, st.activeSpec.hex, Math.max(4, Math.round(7 * sprayIntensity)));
          deps.realisticVfx.emitMist(sprayOrigin, st.activeSpec.hex, Math.max(2, Math.round(4 * sprayIntensity)), 1.2 * sc);
          if (isPrimaryOrEdu && elapsed > 0.7 && Math.floor(elapsed / 0.85) !== Math.floor((elapsed - dt) / 0.85)) {
            cur.audioEngine.playPaintSpraySound(sprayIntensity * 0.85);
          }
        }
        if (!st.painted && elapsed >= washDurationSec * 0.45) {
          st.painted = true;
          actor.meta.color = st.activeSpec.hex;
          updateRigColor(actor.rig, st.activeSpec.hex);
          deps.squashMap.set(aid, 0.56);
          deps.spawnBurst(new THREE.Vector3(ap.x, ap.y + 1.3 * actor.meta.scale, ap.z), st.activeSpec.hex, Math.max(12, Math.round(16 * sprayIntensity)));
        }
        if (elapsed >= washDurationSec) {
          if (!st.painted) {
            st.painted = true;
            actor.meta.color = st.activeSpec.hex;
            updateRigColor(actor.rig, st.activeSpec.hex);
          }
          st.phase = 'exiting';
          st.phaseStartedAt = clockElapsed;
        }
      } else if (st.phase === 'exiting') {
        deps.activePaintTunnelIds.add(pt.id);
        const exitTimedOut = clockElapsed - st.phaseStartedAt >= 3.2;
        if ((!pass.inside && Math.abs(pass.localZ) >= 6.8 * sc) || exitTimedOut) {
          deps.spawnBurst(new THREE.Vector3(ap.x, ap.y + 1.6 * actor.meta.scale, ap.z), st.activeSpec.hex, Math.max(16, Math.round(20 * sprayIntensity)));
          if (isPrimaryOrEdu) {
            const phrase = buildColorExitPhrase(st.activeSpec, activeLang, phraseStyle, actor.meta.name, actor.meta.name);
            cur.audioEngine.playPaintColorVoice(st.activeSpec, {
              lang: activeLang,
              phraseStyle,
              assetId: actor.meta.assetId,
              fallbackPhrase: phrase,
              preferTts,
            });
            cur.onPaintTunnelExit?.(aid, st.activeSpec, phrase);
          }
          if (isSingleBooth) {
            const palette = ctCfg ? resolveActiveColorList(ctCfg) : BUILTIN_COLOR_TUNNEL_PALETTE;
            const order = ctCfg?.order ?? 'sequential';
            const { color: nextOpt, nextIndex } = pickNextBoothColor(palette, st.colorIndex, st.activeSpec.hex, order);
            const nextSpec: PaintTunnelSpec = { id: nextOpt.id, hex: nextOpt.hex, nameEn: nextOpt.nameEn, nameId: nextOpt.nameId };
            updatePaintBoothColor(pt.entry.rig, nextSpec, activeLang === 'id' ? nextSpec.nameId : nextSpec.nameEn);
            pt.entry.meta.color = nextSpec.hex;
            pt.entry.meta.decalText = formatPaintTunnelDecal(nextSpec);
            st.colorIndex = nextIndex;
          }
          st.phase = 'showcase';
          st.phaseStartedAt = clockElapsed;
        }
      } else if (st.phase === 'showcase') {
        if (isPrimaryOrEdu) {
          activeBoothCameraInfo = {
            actorId: aid,
            phase: 'showcase',
            boothPos: tp.clone(),
            boothRotY: pt.entry.meta.rotationY ?? 0,
            boothScale: sc,
          };
        }
        if (clockElapsed - st.phaseStartedAt >= zoomDurationSec) {
          deps.boothCooldownMap.set(stateKey, clockElapsed);
          deps.paintTunnelStateMap.delete(stateKey);
        }
      }
    }
  });

  return activeBoothCameraInfo;
}
