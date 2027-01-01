import type { VClipExpressionId } from './expressions.ts';
import type { VClipAction, VClipMoodPresetId, VClipSectionKind } from './types.ts';
import { FASE12_ACTION_EXPRESSIONS } from './fase12ActionExpressions.ts';
import { FASE13_ACTION_EXPRESSIONS } from './fase13ActionExpressions.ts';

const ACTION_EXPRESSION_MAP: Partial<Record<VClipAction, VClipExpressionId>> = {
  ...FASE12_ACTION_EXPRESSIONS,
  ...FASE13_ACTION_EXPRESSIONS,
  // Core preserved mappings (verified by existing unit tests)
  sway_sing: 'singing',
  smash_guitar: 'angry',
  duo_argue: 'angry',
  drop_umbrella: 'crying',
  pick_flower: 'shy',
  duo_umbrella: 'shy',
  sip_coffee: 'relieved',
  duo_hug: 'relieved',
  duo_motor_ride: 'happy',
  sit_think: 'sad',
  // Romantic & Warm (love, awe, hopeful, proud, grateful, excited)
  duo_hold_hands: 'love',
  duo_give_flower: 'love',
  duo_slow_dance: 'love',
  duo_share_scarf: 'love',
  duo_cafe_date: 'love',
  look_sky: 'awe',
  duo_stargaze: 'awe',
  duo_watch_sunset: 'awe',
  release_lantern: 'awe',
  hold_sparkler: 'awe',
  open_curtain: 'hopeful',
  open_gate: 'hopeful',
  exit_tunnel_light: 'hopeful',
  paper_plane: 'hopeful',
  smile_ahead: 'hopeful',
  stretch_sunrise: 'proud',
  paint_canvas: 'proud',
  tie_shoelaces: 'proud',
  duo_make_up: 'grateful',
  duo_comfort: 'grateful',
  duo_quiet_bench: 'grateful',
  water_plant: 'grateful',
  duo_amusement_park: 'excited',
  duo_road_trip: 'excited',
  duo_birthday: 'excited',
  duo_selfie: 'excited',
  duo_happy_wave: 'excited',
  duo_play_rain: 'excited',
  roll_car_window: 'excited',
  // Melancholic (heartbroken, disappointed, lonely, regretful, empty, nostalgic)
  tear_letter: 'heartbroken',
  rip_diary: 'heartbroken',
  duo_apart: 'heartbroken',
  duo_walk_away: 'heartbroken',
  duo_return_box: 'disappointed',
  check_watch: 'disappointed',
  close_door: 'disappointed',
  duo_back_to_back: 'disappointed',
  stand_pier: 'lonely',
  stand_rain_busstop: 'lonely',
  window_rain: 'lonely',
  walk_tracks: 'lonely',
  duo_wave_goodbye: 'regretful',
  look_mirror: 'regretful',
  place_ring: 'regretful',
  walk_sad: 'empty',
  listen_headphones: 'empty',
  wipe_fog_window: 'empty',
  read_letter: 'nostalgic',
  look_photo: 'nostalgic',
  write_letter: 'nostalgic',
  duo_train_ride: 'nostalgic',
  duo_rowboat: 'nostalgic',
  duo_cinema: 'nostalgic',
  play_guitar_solo: 'nostalgic',
  car_window_view: 'longing',
  sit_swing: 'longing',
  duo_campfire: 'relieved',
  // Conflict & Tense (disgust, anxious, jealous, suspicious, confused, frustrated, overwhelmed)
  sweep_desk: 'disgust',
  pack_suitcase: 'anxious',
  turn_on_desk_lamp: 'anxious',
  duo_jealous: 'jealous',
  duo_awkward_meet: 'suspicious',
  kick_sand: 'confused',
  take_photo: 'confused',
  pound_table: 'frustrated',
  throw_stone: 'frustrated',
  cover_face: 'overwhelmed',
  hug_knees: 'overwhelmed',
  shout_sky: 'determined',
  duo_chase_stay: 'determined',
  duo_rail_lean: 'shy',
  // Happy group
  run_dramatic: 'happy',
  duo_walk: 'happy',
  duo_picnic: 'happy',
  duo_horse_ride: 'happy',
  duo_duet_music: 'singing',
};

/**
 * Resolves the most accurate facial expression from lyrics, action map, chorus energy, or mood intro.
 */
export function resolveActionExpression(
  action: VClipAction,
  sectionKind: VClipSectionKind,
  hasLyric: boolean,
  moodId?: VClipMoodPresetId,
  emotionOverride?: VClipExpressionId,
): VClipExpressionId {
  if (emotionOverride) return emotionOverride;
  if (hasLyric || action === 'sway_sing' || action === 'duo_duet_music' || action === 'duo_karaoke' || action === 'stage_lead_vocal' || action === 'duo_stage_spotlight' || action === 'studio_mic_booth') return 'singing';
  const mapped = ACTION_EXPRESSION_MAP[action];
  if (mapped) return mapped;
  if (sectionKind === 'chorus') return 'happy';
  if (sectionKind === 'intro') {
    if (moodId === 'ceria_musim_semi' || moodId === 'summer_roadtrip' || moodId === 'city_pop_90s') return 'happy';
    if (moodId === 'fajar_damai') return 'relieved';
    if (moodId === 'senja_nostalgia' || moodId === 'night_drive_neon') return 'longing';
    if (moodId === 'galau_hujan' || moodId === 'midnight_ballad') return 'sad';
  }
  return 'neutral';
}
