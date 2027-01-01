import type { VClipExpressionId } from './expressions.ts';
import type { VClipAction } from './types.ts';

/**
 * Facial expression mapping for all 20 new Fase 13 music-reactive actions.
 */
export const FASE13_ACTION_EXPRESSIONS: Partial<Record<VClipAction, VClipExpressionId>> = {
  club_dance_floor: 'excited',
  dj_booth_drop: 'proud',
  duo_club_dance: 'excited',
  eq_wall_stage: 'awe',
  neon_eq_tunnel: 'determined',
  car_bass_trunk: 'proud',
  stage_lead_vocal: 'singing',
  concert_crowd_solo: 'awe',
  duo_concert_crowd: 'excited',
  duo_stage_spotlight: 'singing',
  stage_drop_burst: 'excited',
  backstage_ready: 'determined',
  rooftop_dj_session: 'happy',
  play_electric_guitar: 'determined',
  play_drum_set: 'excited',
  play_synth_keys: 'relieved',
  duo_band_jam: 'excited',
  circular_eq_ring: 'awe',
  waveform_horizon: 'awe',
  studio_mic_booth: 'singing',
};
