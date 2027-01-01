import type { VClipSetpieceId } from './worldCatalog.ts';
import type { VClipDirectorSettings, VClipFabricPatternId } from './director.ts';
import type { VClipStoryArcId } from './storyArc.ts';

export type VClipCastMode = 'girl' | 'boy' | 'duo';

export type VClipAction =
  | 'walk_normal' | 'walk_sad' | 'sit_bench' | 'sit_think' | 'look_sky' | 'run_dramatic'
  | 'sway_sing' | 'drive_cruise' | 'car_window_view' | 'duo_walk' | 'duo_apart'
  | 'write_letter' | 'read_letter' | 'window_rain' | 'pick_flower' | 'sip_coffee'
  | 'smash_guitar' | 'shout_sky' | 'drop_umbrella' | 'pack_suitcase' | 'stretch_sunrise'
  | 'duo_argue' | 'duo_back_to_back' | 'duo_walk_away' | 'duo_wave_goodbye'
  | 'duo_umbrella' | 'duo_hold_hands' | 'duo_cinema' | 'duo_horse_ride' | 'duo_hug' | 'duo_motor_ride'
  | 'release_lantern' | 'throw_stone' | 'hug_knees' | 'play_guitar_solo' | 'paper_plane'
  | 'duo_campfire' | 'duo_slow_dance' | 'duo_give_flower' | 'duo_stargaze' | 'duo_make_up'
  | 'look_photo' | 'tear_letter' | 'water_plant' | 'listen_headphones' | 'hold_sparkler'
  | 'duo_watch_sunset' | 'duo_share_scarf' | 'duo_picnic' | 'duo_birthday' | 'duo_comfort'
  | 'take_photo' | 'paint_canvas' | 'sit_swing' | 'check_watch' | 'cover_face'
  | 'duo_selfie' | 'duo_cafe_date' | 'duo_duet_music' | 'duo_play_rain' | 'duo_happy_wave'
  | 'sweep_desk' | 'pound_table' | 'look_mirror' | 'close_door' | 'place_ring'
  | 'duo_rowboat' | 'duo_return_box' | 'duo_awkward_meet' | 'duo_quiet_bench' | 'duo_chase_stay'
  | 'stand_pier' | 'rip_diary' | 'walk_tracks' | 'kick_sand' | 'open_curtain' | 'smile_ahead'
  | 'duo_road_trip' | 'duo_train_ride' | 'duo_amusement_park' | 'duo_jealous'
  | 'open_gate' | 'wipe_fog_window' | 'stand_rain_busstop' | 'tie_shoelaces'
  | 'turn_on_desk_lamp' | 'exit_tunnel_light' | 'roll_car_window' | 'duo_rail_lean'
  // Fase 12 A: Duo rides & fun (13)
  | 'duo_ferris_ride' | 'duo_roller_coaster' | 'duo_carousel' | 'duo_hot_air_balloon'
  | 'duo_tandem_bike' | 'duo_ferry_deck' | 'duo_fly_kite' | 'duo_snow_play'
  | 'duo_night_bbq' | 'duo_claw_machine' | 'duo_night_market' | 'duo_karaoke' | 'duo_skating_pair'
  // Fase 12 B: Duo romantic & sweet (9)
  | 'duo_share_earphone' | 'duo_love_lock' | 'duo_wish_ribbon' | 'duo_string_dance'
  | 'duo_meteor_shower' | 'duo_wipe_rain' | 'duo_share_jacket' | 'duo_draw_sand' | 'duo_release_lantern'
  // Fase 12 C: Duo conflict & drama (6)
  | 'duo_grab_hand' | 'duo_throw_ring' | 'duo_door_apart' | 'duo_brush_past'
  | 'duo_rain_argue' | 'duo_turn_off_light'
  // Fase 12 D: Duo support & farewell (6)
  | 'duo_pinky_promise' | 'duo_pull_train' | 'duo_walk_gate' | 'duo_stairs_rest'
  | 'duo_release_balloon' | 'duo_back_lean'
  // Fase 12 E: Solo melancholic & longing (7)
  | 'wait_bus_rain' | 'foggy_window_write' | 'cliff_watch' | 'wait_phone_call'
  | 'cold_glass_bar' | 'look_calendar' | 'bridge_night_stand'
  // Fase 12 F: Solo conflict burst (6)
  | 'toss_phone_bed' | 'push_chair' | 'crumple_paper' | 'drop_photo_frame'
  | 'kneel_exhausted' | 'grip_fence_rain'
  // Fase 12 G: Solo calm & nostalgic (7)
  | 'play_vinyl' | 'brew_pourover' | 'light_candle' | 'read_hammock'
  | 'fly_kite_solo' | 'feed_stray_cat' | 'dip_feet_water'
  // Fase 12 H: Solo hope & rising (5 new; tie_shoelaces/roll_car_window/exit_tunnel_light already exist)
  | 'open_gate_out' | 'climb_rooftop_stairs' | 'tag_suitcase' | 'stand_boat_bow' | 'turn_on_lamp';

export type VClipWeather =
  | 'none'
  | 'rain_soft'
  | 'sakura_petals'
  | 'snow_drift'
  | 'dust_golden'
  | 'lantern_rise'
  | 'heavy_storm'
  | 'morning_mist'
  | 'autumn_leaves'
  | 'fireflies_night'
  | 'sunshower';

export type VClipColorGrade =
  | 'sad_rain_blue'
  | 'warm_sunset'
  | 'cyber_neon'
  | 'monochrome_film'
  | 'clean_daylight'
  | 'teal_orange'
  | 'golden_honey'
  | 'pastel_mint'
  | 'emerald_mist'
  | 'sepia_warm';

export type VClipCameraStyle =
  | 'wide_establishing'
  | 'side_track'
  | 'over_shoulder'
  | 'low_hero'
  | 'orbit_chorus'
  | 'car_side_rig'
  | 'dolly_push'
  | 'crane_reveal'
  | 'cockpit_hood'
  | 'diagonal_flyby'
  | 'dolly_zoom'
  | 'pedestal_rise'
  | 'silhouette_backtrack'
  | 'rack_focus_closeup'
  | 'topdown_drone'
  | 'low_wheel_chase';

export type VClipMoodPresetId =
  | 'galau_hujan'
  | 'senja_nostalgia'
  | 'night_drive_neon'
  | 'ceria_musim_semi'
  | 'fajar_damai'
  | 'midnight_ballad'
  | 'summer_roadtrip'
  | 'city_pop_90s';

export type VClipLyricPosition = 'bottom_center' | 'left_editorial' | 'center_lyric_video';

export type VClipSectionKind = 'intro' | 'verse' | 'pre_chorus' | 'chorus' | 'bridge' | 'outro';

export type VClipMapId =
  | 'lembah_sakura'
  | 'teluk_aurora'
  | 'festival_lampion'
  | 'kota_cyberpunk'
  | 'pesisir'
  | 'salju'
  | 'hutan_kunang'
  | 'kota_terbengkalai'
  | 'darat'
  | 'gunung';

export type VClipOutfitId =
  | 'coat' | 'hoodie' | 'jacket' | 'dress'
  | 'sweater' | 'flannel' | 'blazer' | 'cardigan' | 'varsity' | 'trench';
export type VClipHatId = 'none' | 'cap' | 'beanie' | 'fedora' | 'bucket';
export type VClipShoeId =
  | 'sneakers' | 'boots' | 'loafers' | 'heels'
  | 'oxford_high' | 'sandals' | 'hightop' | 'ankle_boots';
export type VClipPropId = 'none' | 'umbrella' | 'guitar' | 'headphones' | 'scarf';
export type VClipVehicleId =
  | 'sedan' | 'coupe' | 'suv' | 'van'
  | 'convertible' | 'hatchback' | 'pickup_retro' | 'muscle_classic' | 'wagon' | 'campervan' | 'kei_car';

export interface VClipCharacterStyle {
  hairColor: string;
  outfitColor: string;
  accentColor: string;
  skinColor: string;
  outfitId?: VClipOutfitId;
  hatId?: VClipHatId;
  hatColor?: string;
  shoeId?: VClipShoeId;
  shoeColor?: string;
  propId?: VClipPropId;
  propColor?: string;
  pattern?: VClipFabricPatternId;
}

export interface VClipLyricLine {
  id: string;
  startSec: number;
  endSec: number;
  text: string;
}

export interface VClipSegment {
  id: string;
  index: number;
  label: string;
  sectionKind: VClipSectionKind;
  startSec: number;
  endSec: number;
  energy01: number;
  mapId: VClipMapId;
  worldMapId?: string;
  setpieceId?: VClipSetpieceId;
  action: VClipAction;
  weather: VClipWeather;
  colorGrade: VClipColorGrade;
  camera: VClipCameraStyle;
  spotZone?: 'auto' | 'waterfront' | 'center' | 'corner' | 'edge' | 'scenic_prop' | 'lane';
  spotId?: string;
  spotOffset?: number;
}

export type VClipVisualizerStyleId = 'none' | 'bars' | 'ring';

export interface VClipMultiBandCurves {
  sampleRateHz: number;
  bass: number[];
  mid: number[];
  treble: number[];
}

export interface VClipAudioBandsFrame {
  bass: number;
  mid: number;
  treble: number;
}

export interface VClipAudioAnalysis {
  durationSec: number;
  bpm: number;
  beatTimesSec: number[];
  energyCurve: number[]; // normalized 0..1 at 1Hz bins
  peakChorusStartSec: number;
  peakChorusEndSec: number;
  multiBand?: VClipMultiBandCurves;
}

export interface VClipProjectConfig {
  title: string;
  artist: string;
  moodId: VClipMoodPresetId;
  cast: VClipCastMode;
  girlStyle: VClipCharacterStyle;
  boyStyle: VClipCharacterStyle;
  vehicleId?: VClipVehicleId;
  entityVehicleId?: string;
  cameoEntityId?: string;
  carColor: string;
  letterbox: boolean;
  lyricPosition: VClipLyricPosition;
  showTitleCard: boolean;
  lyrics: VClipLyricLine[];
  segments: VClipSegment[];
  durationSec: number;
  bpm: number;
  beatTimesSec: number[];
  multiBand?: VClipMultiBandCurves;
  audioReactive?: boolean;
  kineticLyrics?: boolean;
  visualizerStyle?: VClipVisualizerStyleId;
  storyArcId?: VClipStoryArcId;
  sponsor?: {
    enabled: boolean;
    exclusiveCampaignId: string;
    showLowerThird: boolean;
    showEndSlate: boolean;
  };
  director?: VClipDirectorSettings;
  activeShortOverlay?: {
    startSec: number;
    endSec: number;
    teaserText: string;
    ctaText: string;
  };
}

export interface VClipActiveFrameState {
  timeSec: number;
  segment: VClipSegment;
  segmentProgress01: number;
  fadeBlack01: number; // 0 = clear, 1 = full dip-to-black
  beatPulse01: number; // 0..1 exponential kick decay
  audioBands?: VClipAudioBandsFrame;
  activeLyric: { text: string; alpha: number; lineProgress01?: number } | null;
  titleCardAlpha: number;
  sponsorLowerThirdAlpha?: number;
  sponsorEndSlateAlpha?: number;
}
