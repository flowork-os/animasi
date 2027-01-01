import type { VClipExpressionId } from './expressions.ts';
import type { VClipAction } from './types.ts';

/**
 * Facial expression mapping for all 59 new Fase 12 actions using the 31-expression catalog.
 */
export const FASE12_ACTION_EXPRESSIONS: Partial<Record<VClipAction, VClipExpressionId>> = {
  // A. Duo rides & fun
  duo_ferris_ride: 'awe',
  duo_roller_coaster: 'excited',
  duo_carousel: 'happy',
  duo_hot_air_balloon: 'awe',
  duo_tandem_bike: 'excited',
  duo_ferry_deck: 'relieved',
  duo_fly_kite: 'happy',
  duo_snow_play: 'excited',
  duo_night_bbq: 'grateful',
  duo_claw_machine: 'excited',
  duo_night_market: 'happy',
  duo_karaoke: 'singing',
  duo_skating_pair: 'excited',
  // B. Duo romantic & sweet
  duo_share_earphone: 'love',
  duo_love_lock: 'hopeful',
  duo_wish_ribbon: 'hopeful',
  duo_string_dance: 'love',
  duo_meteor_shower: 'awe',
  duo_wipe_rain: 'shy',
  duo_share_jacket: 'grateful',
  duo_draw_sand: 'love',
  duo_release_lantern: 'hopeful',
  // C. Duo conflict & drama
  duo_grab_hand: 'anxious',
  duo_throw_ring: 'heartbroken',
  duo_door_apart: 'disappointed',
  duo_brush_past: 'regretful',
  duo_rain_argue: 'angry',
  duo_turn_off_light: 'empty',
  // D. Duo support & farewell
  duo_pinky_promise: 'determined',
  duo_pull_train: 'anxious',
  duo_walk_gate: 'nostalgic',
  duo_stairs_rest: 'empty',
  duo_release_balloon: 'relieved',
  duo_back_lean: 'proud',
  // E. Solo melancholic & longing
  wait_bus_rain: 'lonely',
  foggy_window_write: 'nostalgic',
  cliff_watch: 'longing',
  wait_phone_call: 'anxious',
  cold_glass_bar: 'empty',
  look_calendar: 'regretful',
  bridge_night_stand: 'lonely',
  // F. Solo conflict burst
  toss_phone_bed: 'frustrated',
  push_chair: 'angry',
  crumple_paper: 'frustrated',
  drop_photo_frame: 'heartbroken',
  kneel_exhausted: 'overwhelmed',
  grip_fence_rain: 'heartbroken',
  // G. Solo calm & nostalgic
  play_vinyl: 'nostalgic',
  brew_pourover: 'relieved',
  light_candle: 'grateful',
  read_hammock: 'relieved',
  fly_kite_solo: 'happy',
  feed_stray_cat: 'grateful',
  dip_feet_water: 'relieved',
  // H. Solo hope & rising
  open_gate_out: 'hopeful',
  climb_rooftop_stairs: 'determined',
  tag_suitcase: 'excited',
  stand_boat_bow: 'proud',
  turn_on_lamp: 'hopeful',
};
