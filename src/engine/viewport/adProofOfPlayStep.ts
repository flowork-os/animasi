import type * as THREE from 'three';
import type { AdEffectiveVideoFormat, AdModeKey } from '../../sim/adPlatform.ts';
import {
  computeProjectedCoverageRatio,
  computeShortsNdcClipHalfX,
  recordVisibilitySample,
  saveProofOfPlayEntries,
  type ProofOfPlayStore,
} from '../../sim/adProofOfPlay.ts';
import type { TerrainState } from '../../sim/types.ts';
import type { AdBillboardEntry } from './adBillboardsSync.ts';

export interface AdProofOfPlayState {
  lastProofSampleAt: number;
  lastProofSaveAt: number;
  proofDirty: boolean;
}

export function stepAdProofOfPlaySampler(
  adBillboardEntries: Map<string, AdBillboardEntry>,
  camera: THREE.PerspectiveCamera,
  terrain: TerrainState,
  activeAdModeKey: AdModeKey,
  activeAdVideoFormat: AdEffectiveVideoFormat,
  proofStore: ProofOfPlayStore,
  proofCorner: THREE.Vector3,
  state: AdProofOfPlayState,
  clockElapsed: number,
): void {
  if (adBillboardEntries.size === 0 || clockElapsed - state.lastProofSampleAt < 0.25) return;
  const sampleDt = state.lastProofSampleAt < 0 ? 0.25 : Math.min(0.6, clockElapsed - state.lastProofSampleAt);
  state.lastProofSampleAt = clockElapsed;
  const mapId = terrain.customMapName || terrain.presetId || 'map';
  const clipHalfX =
    activeAdVideoFormat === '9:16' ? computeShortsNdcClipHalfX(camera.aspect || 16 / 9) : 1;
  adBillboardEntries.forEach((entry) => {
    if (!entry.rig.group.visible || entry.smash) return;
    const col = entry.rig.collider;
    const cx = entry.placement.x;
    const cy = entry.placement.y + col.boardCenterY;
    const cz = entry.placement.z;
    const distSq = camera.position.distanceToSquared(proofCorner.set(cx, cy, cz));
    if (distSq > 165 * 165) return;
    const ry = entry.placement.rotationY;
    const hw = col.boardW * 0.5;
    const hh = col.boardH * 0.5;
    const cosR = Math.cos(ry);
    const sinR = Math.sin(ry);
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let anyInFront = false;
    if (entry.placement.placementKind === 'road_decal') {
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const lx = sx * hw;
          const lz = sz * hh;
          proofCorner.set(cx + cosR * lx + sinR * lz, entry.placement.y + 0.085, cz - sinR * lx + cosR * lz);
          proofCorner.project(camera);
          if (proofCorner.z >= -1 && proofCorner.z <= 1) anyInFront = true;
          if (proofCorner.x < minX) minX = proofCorner.x;
          if (proofCorner.x > maxX) maxX = proofCorner.x;
          if (proofCorner.y < minY) minY = proofCorner.y;
          if (proofCorner.y > maxY) maxY = proofCorner.y;
        }
      }
    } else {
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          proofCorner.set(cx + cosR * sx * hw, cy + sy * hh, cz - sinR * sx * hw);
          proofCorner.project(camera);
          if (proofCorner.z >= -1 && proofCorner.z <= 1) anyInFront = true;
          if (proofCorner.x < minX) minX = proofCorner.x;
          if (proofCorner.x > maxX) maxX = proofCorner.x;
          if (proofCorner.y < minY) minY = proofCorner.y;
          if (proofCorner.y > maxY) maxY = proofCorner.y;
        }
      }
    }
    const cov = computeProjectedCoverageRatio(minX, maxX, minY, maxY, !anyInFront, clipHalfX);
    if (cov > 0) {
      recordVisibilitySample(proofStore, {
        instanceId: entry.placement.instanceId,
        campaignId: entry.placement.item.campaignId || entry.placement.item.id,
        label: entry.placement.item.text || entry.placement.item.mediaName || 'Reklame',
        mode: activeAdModeKey,
        mapId,
        coverageRatio: cov,
        dtSec: sampleDt,
      });
      state.proofDirty = true;
    }
  });
  if (state.proofDirty && clockElapsed - state.lastProofSaveAt >= 4.0) {
    saveProofOfPlayEntries(proofStore.entries);
    state.lastProofSaveAt = clockElapsed;
    state.proofDirty = false;
  }
}
