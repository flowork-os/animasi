import type { VClipAction } from '../../sim/vclip/types.ts';
import type { VClipCharacterRig } from '../characters/index.ts';
import { applyClubDanceFloor } from './club_dance_floor/index.ts';
import { applyDjBoothDrop } from './dj_booth_drop/index.ts';
import { applyEqWallStage } from './eq_wall_stage/index.ts';
import { applyNeonEqTunnel } from './neon_eq_tunnel/index.ts';
import { applyCarBassTrunk } from './car_bass_trunk/index.ts';
import { applyStageLeadVocal } from './stage_lead_vocal/index.ts';
import { applyConcertCrowdSolo } from './concert_crowd_solo/index.ts';
import { applyStageDropBurst } from './stage_drop_burst/index.ts';
import { applyBackstageReady } from './backstage_ready/index.ts';
import { applyRooftopDjSession } from './rooftop_dj_session/index.ts';
import { applyPlayElectricGuitar } from './play_electric_guitar/index.ts';
import { applyPlayDrumSet } from './play_drum_set/index.ts';
import { applyPlaySynthKeys } from './play_synth_keys/index.ts';
import { applyCircularEqRing } from './circular_eq_ring/index.ts';
import { applyWaveformHorizon } from './waveform_horizon/index.ts';
import { applyStudioMicBooth } from './studio_mic_booth/index.ts';

type ActionFn = (rig: VClipCharacterRig, t: number, beatPulse01: number, phaseOffset: number, vocalMid01?: number, localSec?: number) => void;

export const FASE13_SOLO_ACTIONS: Partial<Record<VClipAction, ActionFn>> = {
  club_dance_floor: applyClubDanceFloor,
  dj_booth_drop: applyDjBoothDrop,
  eq_wall_stage: applyEqWallStage,
  neon_eq_tunnel: applyNeonEqTunnel,
  car_bass_trunk: applyCarBassTrunk,
  stage_lead_vocal: applyStageLeadVocal,
  concert_crowd_solo: applyConcertCrowdSolo,
  stage_drop_burst: applyStageDropBurst,
  backstage_ready: applyBackstageReady,
  rooftop_dj_session: applyRooftopDjSession,
  play_electric_guitar: applyPlayElectricGuitar,
  play_drum_set: applyPlayDrumSet,
  play_synth_keys: applyPlaySynthKeys,
  circular_eq_ring: applyCircularEqRing,
  waveform_horizon: applyWaveformHorizon,
  studio_mic_booth: applyStudioMicBooth,
};
