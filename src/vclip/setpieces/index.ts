import type * as THREE from 'three';
import type { VClipColorGrade, VClipSetpieceId } from '../../sim/vclip/index.ts';
import { buildAcousticStageSetpiece } from './acousticStage.ts';
import { buildApartmentBalconySetpiece } from './apartmentBalcony.ts';
import { buildBedroomWindowSetpiece } from './bedroomWindow.ts';
import { buildBusStopRainSetpiece } from './busStopRain.ts';
import { buildNightCafeSetpiece } from './nightCafe.ts';
import { buildNightParkSetpiece } from './nightPark.ts';
import { buildRooftopRainSetpiece } from './rooftopRain.ts';
import { buildSunsetPierSetpiece } from './sunsetPier.ts';
import { buildTrainSunsetSetpiece } from './trainSunset.ts';
import { buildWoodenPierSetpiece } from './woodenPier.ts';
import { buildNeonKonbiniSetpiece } from './neonKonbini.ts';
import { buildWarmLibrarySetpiece } from './warmLibrary.ts';
import { buildBeachCampfireSetpiece } from './beachCampfire.ts';
import { buildStringLightParkSetpiece } from './stringLightPark.ts';
import type { VClipSetpieceRef } from './types.ts';

const SETPIECE_BUILDERS: Record<Exclude<VClipSetpieceId, 'none'>, () => VClipSetpieceRef> = {
  train_sunset: buildTrainSunsetSetpiece,
  rooftop_rain: buildRooftopRainSetpiece,
  night_cafe: buildNightCafeSetpiece,
  bedroom_window: buildBedroomWindowSetpiece,
  wooden_pier: buildWoodenPierSetpiece,
  acoustic_stage: buildAcousticStageSetpiece,
  bus_stop_rain: buildBusStopRainSetpiece,
  night_park: buildNightParkSetpiece,
  sunset_pier: buildSunsetPierSetpiece,
  apartment_balcony: buildApartmentBalconySetpiece,
  neon_konbini: buildNeonKonbiniSetpiece,
  warm_library: buildWarmLibrarySetpiece,
  beach_campfire: buildBeachCampfireSetpiece,
  string_light_park: buildStringLightParkSetpiece,
};

export interface VClipSetpiecesHost {
  update: (setpieceId: VClipSetpieceId | undefined, timeSec: number, beatPulse01: number, grade: VClipColorGrade) => boolean;
  dispose: () => void;
}

/**
 * Lazy host managing the 10 hero interior/terrace MV setpiece plugins.
 * Disposes previous setpiece resources immediately on switch.
 */
export function createVClipSetpiecesHost(scene: THREE.Scene): VClipSetpiecesHost {
  let activeId: VClipSetpieceId = 'none';
  let activeRef: VClipSetpieceRef | null = null;

  const clear = () => {
    if (activeRef) {
      scene.remove(activeRef.group);
      activeRef.dispose();
      activeRef = null;
    }
    activeId = 'none';
  };

  const update = (
    setpieceId: VClipSetpieceId | undefined,
    timeSec: number,
    beatPulse01: number,
    grade: VClipColorGrade,
  ): boolean => {
    const next: VClipSetpieceId = setpieceId && setpieceId !== 'none' ? setpieceId : 'none';
    if (next === 'none') {
      if (activeId !== 'none') clear();
      return false;
    }
    if (activeId !== next) {
      clear();
      const builder = SETPIECE_BUILDERS[next];
      if (!builder) return false;
      activeRef = builder();
      activeId = next;
      scene.add(activeRef.group);
    }
    activeRef?.update(timeSec, beatPulse01, grade);
    return true;
  };

  return { update, dispose: clear };
}
