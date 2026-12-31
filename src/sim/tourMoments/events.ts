import type { TourLetterCheckpoint, TourMomentSpec } from './defs.ts';

export type TourMomentEvent =
  | { type: 'letter_checkpoint'; checkpoint: TourLetterCheckpoint; index: number }
  | { type: 'word_complete'; moment: TourMomentSpec; word: string }
  | { type: 'wash_enter'; moment: TourMomentSpec }
  | { type: 'wash_exit'; moment: TourMomentSpec }
  | { type: 'bridge_start'; moment: TourMomentSpec }
  | { type: 'bridge_plank_drop'; moment: TourMomentSpec; count: number; total: number }
  | { type: 'bridge_ready'; moment: TourMomentSpec }
  | { type: 'pattern_prompt'; moment: TourMomentSpec }
  | { type: 'pattern_correct'; moment: TourMomentSpec }
  | { type: 'color_splash_enter'; moment: TourMomentSpec; colorHex: string }
  | { type: 'color_splash_exit'; moment: TourMomentSpec }
  | { type: 'garage_prompt'; moment: TourMomentSpec }
  | { type: 'garage_match_done'; moment: TourMomentSpec }
  | { type: 'shadow_start'; moment: TourMomentSpec }
  | { type: 'shadow_tick'; moment: TourMomentSpec; value: 1 | 2 | 3 }
  | { type: 'shadow_reveal'; moment: TourMomentSpec }
  | { type: 'sound_start'; moment: TourMomentSpec }
  | { type: 'sound_tick'; moment: TourMomentSpec; value: 1 | 2 | 3 }
  | { type: 'sound_reveal'; moment: TourMomentSpec }
  | { type: 'light_red'; moment: TourMomentSpec }
  | { type: 'light_tick'; moment: TourMomentSpec; value: 1 | 2 | 3 }
  | { type: 'light_green'; moment: TourMomentSpec }
  | { type: 'mud_enter'; moment: TourMomentSpec }
  | { type: 'mud_exit'; moment: TourMomentSpec }
  | { type: 'animal_cross_start'; moment: TourMomentSpec }
  | { type: 'animal_cross_count'; moment: TourMomentSpec; count: number; total: number }
  | { type: 'animal_cross_done'; moment: TourMomentSpec }
  | { type: 'rail_gate_down'; moment: TourMomentSpec }
  | { type: 'rail_wagon_count'; moment: TourMomentSpec; count: number; total: number }
  | { type: 'rail_gate_up'; moment: TourMomentSpec }
  | { type: 'jump_launch'; moment: TourMomentSpec }
  | { type: 'jump_ring_pass'; moment: TourMomentSpec }
  | { type: 'toll_arrive'; moment: TourMomentSpec }
  | { type: 'toll_coin_count'; moment: TourMomentSpec; count: number; total: number }
  | { type: 'toll_gate_open'; moment: TourMomentSpec }
  | { type: 'crane_drop_start'; moment: TourMomentSpec }
  | { type: 'crane_drop_tick'; moment: TourMomentSpec; value: 1 | 2 | 3 }
  | { type: 'crane_drop_land'; moment: TourMomentSpec }
  | { type: 'pit_stop_enter'; moment: TourMomentSpec }
  | { type: 'pit_stop_step'; moment: TourMomentSpec; count: number; total: number }
  | { type: 'pit_stop_ready'; moment: TourMomentSpec }
  | { type: 'tunnel_enter'; moment: TourMomentSpec }
  | { type: 'tunnel_reveal'; moment: TourMomentSpec; colorHex: string }
  | { type: 'mystery_box_prompt'; moment: TourMomentSpec }
  | { type: 'mystery_box_smash'; moment: TourMomentSpec; rewardEmoji: string }
  | { type: 'impostor_start'; moment: TourMomentSpec }
  | { type: 'impostor_tick'; moment: TourMomentSpec; value: 1 | 2 | 3 }
  | { type: 'impostor_reveal'; moment: TourMomentSpec }
  | { type: 'drive_thru_arrive'; moment: TourMomentSpec }
  | { type: 'drive_thru_item'; moment: TourMomentSpec; count: number; total: number }
  | { type: 'drive_thru_ready'; moment: TourMomentSpec }
  | { type: 'peek_start'; moment: TourMomentSpec }
  | { type: 'peek_tick'; moment: TourMomentSpec; value: 1 | 2 | 3 }
  | { type: 'peek_reveal'; moment: TourMomentSpec }
  | { type: 'size_gate_prompt'; moment: TourMomentSpec }
  | { type: 'size_gate_pass'; moment: TourMomentSpec }
  | { type: 'ball_pit_enter'; moment: TourMomentSpec }
  | { type: 'ball_pit_exit'; moment: TourMomentSpec }
  | { type: 'drawbridge_raise'; moment: TourMomentSpec }
  | { type: 'drawbridge_horn'; moment: TourMomentSpec }
  | { type: 'drawbridge_lower'; moment: TourMomentSpec }
  | { type: 'bump_enter'; moment: TourMomentSpec }
  | { type: 'bump_hop'; moment: TourMomentSpec; count: number; total: number }
  | { type: 'bump_exit'; moment: TourMomentSpec }
  | { type: 'ice_enter'; moment: TourMomentSpec }
  | { type: 'ice_strike'; moment: TourMomentSpec }
  | { type: 'ice_exit'; moment: TourMomentSpec }
  | { type: 'magnet_start'; moment: TourMomentSpec }
  | { type: 'magnet_pull'; moment: TourMomentSpec; count: number; total: number }
  | { type: 'magnet_done'; moment: TourMomentSpec }
  | { type: 'boulder_start'; moment: TourMomentSpec }
  | { type: 'boulder_dodged'; moment: TourMomentSpec }
  | { type: 'rocket_start'; moment: TourMomentSpec }
  | { type: 'rocket_tick'; moment: TourMomentSpec; value: number }
  | { type: 'rocket_launch'; moment: TourMomentSpec }
  | { type: 'delivery_arrive'; moment: TourMomentSpec }
  | { type: 'delivery_done'; moment: TourMomentSpec }
  | { type: 'billboard_enter'; moment: TourMomentSpec }
  | { type: 'billboard_exit'; moment: TourMomentSpec }
  | { type: 'squeeze_start'; moment: TourMomentSpec }
  | { type: 'squeeze_tick'; moment: TourMomentSpec; value: 1 | 2 | 3 }
  | { type: 'squeeze_pass'; moment: TourMomentSpec }
  | { type: 'domino_start'; moment: TourMomentSpec }
  | { type: 'domino_topple'; moment: TourMomentSpec; count: number; total: number }
  | { type: 'domino_finale'; moment: TourMomentSpec }
  | { type: 'fragile_start'; moment: TourMomentSpec }
  | { type: 'fragile_plank_drop'; moment: TourMomentSpec; count: number; total: number }
  | { type: 'fragile_done'; moment: TourMomentSpec };
