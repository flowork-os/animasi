import type { VClipAction } from './types.ts';

/**
 * Fase 13 music-reactive action metadata (20 new actions: 4 duo + 16 solo).
 */
export const FASE13_VCLIP_ACTIONS: readonly { id: VClipAction; label: string; usesCar?: boolean; duoOnly?: boolean }[] = [
  // B. Club, DJ & dance floor (6)
  { id: 'club_dance_floor', label: 'Lantai Dansa LED Club' },
  { id: 'dj_booth_drop', label: 'DJ Booth & Turntable' },
  { id: 'duo_club_dance', label: 'Joget Club Berdua', duoOnly: true },
  { id: 'eq_wall_stage', label: 'Dinding Equalizer 3D' },
  { id: 'neon_eq_tunnel', label: 'Lorong Neon Berdenyut' },
  { id: 'car_bass_trunk', label: 'Bagasi Mobil Subwoofer', usesCar: true },
  // C. Live stage & concert (7)
  { id: 'stage_lead_vocal', label: 'Vokalis Panggung Besar' },
  { id: 'concert_crowd_solo', label: 'Nonton Konser Sendiri' },
  { id: 'duo_concert_crowd', label: 'Konser Festival Berdua', duoOnly: true },
  { id: 'duo_stage_spotlight', label: 'Duet Sorot Panggung', duoOnly: true },
  { id: 'stage_drop_burst', label: 'Drop Klimaks Konfeti' },
  { id: 'backstage_ready', label: 'Backstage Naik Panggung' },
  { id: 'rooftop_dj_session', label: 'Rooftop DJ Malam' },
  // D. Band instruments & artistic visualizer (7)
  { id: 'play_electric_guitar', label: 'Gitar Listrik & Amp' },
  { id: 'play_drum_set', label: 'Drum Set Reaktif' },
  { id: 'play_synth_keys', label: 'Keyboard Synth LED' },
  { id: 'duo_band_jam', label: 'Duet Band Mini', duoOnly: true },
  { id: 'circular_eq_ring', label: 'Cincin EQ 360°' },
  { id: 'waveform_horizon', label: 'Waveform 3D Cakrawala' },
  { id: 'studio_mic_booth', label: 'Studio Rekaman VU Meter' },
];
