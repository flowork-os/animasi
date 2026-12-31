import type { SceneMoodId, SceneMoodPreset } from './types.ts';

export const SCENE_MOOD_PRESETS: Readonly<Record<SceneMoodId, SceneMoodPreset>> = {
  classic_variety: {
    id: 'classic_variety',
    labelId: 'Variasi Klasik',
    labelEn: 'Classic Variety',
    preferredWeights: {
      car_wash: 1.0, bridge_count: 1.0, pattern_train: 1.0, color_splash: 1.05,
      garage_match: 1.0, shadow_stop: 1.1, sound_mystery: 1.1, traffic_light: 1.0,
      mud_pit: 1.05, animal_crossing: 1.1, rail_crossing: 1.05, jump_ramp_ring: 1.1, toll_gate_count: 1.0,
      crane_drop: 1.05, pit_stop_refuel: 1.0, tunnel_surprise: 1.15,
      mystery_box_smash: 1.3, spot_the_impostor: 1.25, drive_thru_order: 1.1,
      hide_and_seek_peek: 1.2, size_gate: 1.15, ball_pit_drop: 1.25,
      drawbridge_boat: 1.15, speed_bump_bounce: 1.2, ice_slide_drift: 1.2,
      magnet_collect: 1.2, falling_boulder_dodge: 1.1, rocket_countdown: 1.3, delivery_dropoff: 1.15, billboard_flythrough: 1.2,
      squeeze_gate: 1.35, domino_chain: 1.35, fragile_bridge: 1.3,
    },
  },
  city_adventure: {
    id: 'city_adventure',
    labelId: 'Petualangan Kota',
    labelEn: 'City Adventure',
    preferredWeights: {
      traffic_light: 1.9, garage_match: 1.6, car_wash: 1.4, bridge_count: 1.15,
      color_splash: 1.1, shadow_stop: 1.0, sound_mystery: 0.9, pattern_train: 0.85,
      toll_gate_count: 1.75, rail_crossing: 1.55, jump_ramp_ring: 1.35, mud_pit: 0.85, animal_crossing: 0.75,
      crane_drop: 1.65, pit_stop_refuel: 1.55, tunnel_surprise: 1.25,
      mystery_box_smash: 1.25, spot_the_impostor: 1.15, drive_thru_order: 1.85,
      hide_and_seek_peek: 0.95, size_gate: 1.75, ball_pit_drop: 1.2,
      drawbridge_boat: 1.55, speed_bump_bounce: 1.65, ice_slide_drift: 1.2,
      magnet_collect: 1.45, falling_boulder_dodge: 0.9, rocket_countdown: 1.25, delivery_dropoff: 1.85, billboard_flythrough: 1.8,
      squeeze_gate: 1.7, domino_chain: 1.5, fragile_bridge: 1.0,
    },
  },
  safari_nature: {
    id: 'safari_nature',
    labelId: 'Safari & Alam',
    labelEn: 'Safari & Nature',
    preferredWeights: {
      sound_mystery: 1.9, shadow_stop: 1.75, bridge_count: 1.5, car_wash: 1.2,
      pattern_train: 0.95, color_splash: 0.9, traffic_light: 0.75, garage_match: 0.8,
      animal_crossing: 1.95, mud_pit: 1.65, jump_ramp_ring: 1.15, rail_crossing: 0.8, toll_gate_count: 0.7,
      crane_drop: 0.9, pit_stop_refuel: 1.15, tunnel_surprise: 1.4,
      mystery_box_smash: 1.4, spot_the_impostor: 1.55, drive_thru_order: 0.8,
      hide_and_seek_peek: 1.9, size_gate: 1.0, ball_pit_drop: 1.25,
      drawbridge_boat: 1.65, speed_bump_bounce: 1.15, ice_slide_drift: 1.05,
      magnet_collect: 1.1, falling_boulder_dodge: 1.9, rocket_countdown: 1.3, delivery_dropoff: 1.05, billboard_flythrough: 1.0,
      squeeze_gate: 1.2, domino_chain: 1.25, fragile_bridge: 1.85,
    },
  },
  color_sound_party: {
    id: 'color_sound_party',
    labelId: 'Pesta Warna & Suara',
    labelEn: 'Color & Sound Party',
    preferredWeights: {
      color_splash: 1.9, sound_mystery: 1.7, shadow_stop: 1.55, pattern_train: 1.35,
      garage_match: 1.2, car_wash: 1.0, traffic_light: 0.85, bridge_count: 0.85,
      jump_ramp_ring: 1.6, animal_crossing: 1.3, rail_crossing: 1.2, toll_gate_count: 1.15, mud_pit: 0.9,
      crane_drop: 1.25, pit_stop_refuel: 1.2, tunnel_surprise: 1.85,
      mystery_box_smash: 1.7, spot_the_impostor: 1.65, drive_thru_order: 1.1,
      hide_and_seek_peek: 1.5, size_gate: 1.35, ball_pit_drop: 1.85,
      drawbridge_boat: 1.2, speed_bump_bounce: 1.55, ice_slide_drift: 1.85,
      magnet_collect: 1.6, falling_boulder_dodge: 1.2, rocket_countdown: 1.85, delivery_dropoff: 1.2, billboard_flythrough: 1.75,
      squeeze_gate: 1.5, domino_chain: 1.7, fragile_bridge: 1.35,
    },
  },
};

export const SCENE_MOOD_LIST: readonly SceneMoodPreset[] = Object.values(SCENE_MOOD_PRESETS);

export function pickSceneMoodBySeed(seed: number, explicit?: SceneMoodId): SceneMoodId {
  if (explicit && SCENE_MOOD_PRESETS[explicit]) return explicit;
  const keys = Object.keys(SCENE_MOOD_PRESETS) as SceneMoodId[];
  return keys[Math.abs(Math.floor(seed)) % keys.length];
}
