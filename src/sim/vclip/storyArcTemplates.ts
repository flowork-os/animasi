import type { VClipAction, VClipSectionKind, VClipSegment } from './types.ts';
import type { VClipSetpieceId } from './worldCatalog.ts';

export type VClipStoryArcId =
  | 'none'
  | 'classic_ballad'
  | 'night_drive_arc'
  | 'cinematic_climax'
  | 'old_reunion'
  | 'heartbreak_rise'
  | 'summer_holiday'
  | 'sunset_confession';

export interface ArcBeatSpec {
  label: string;
  sectionKind: VClipSectionKind;
  ratio: number;
  energy01: number;
  worldMapId: string;
  setpieceId?: VClipSetpieceId;
  action: VClipAction;
  duoAction?: VClipAction;
  weather: VClipSegment['weather'];
  colorGrade: VClipSegment['colorGrade'];
  camera: VClipSegment['camera'];
}

export const VCLIP_STORY_ARCS: readonly { id: VClipStoryArcId; label: string }[] = [
  { id: 'none', label: 'Bebas (Standar)' },
  { id: 'classic_ballad', label: 'Ballad Melankolis' },
  { id: 'night_drive_arc', label: 'Perjalanan Malam' },
  { id: 'cinematic_climax', label: 'Klimaks Sinematik' },
  { id: 'old_reunion', label: 'Reuni Lama' },
  { id: 'heartbreak_rise', label: 'Patah Hati Bangkit' },
  { id: 'summer_holiday', label: 'Liburan Musim Panas' },
  { id: 'sunset_confession', label: 'Pengakuan Senja' },
];

export const ARC_TEMPLATES: Record<Exclude<VClipStoryArcId, 'none'>, readonly ArcBeatSpec[]> = {
  classic_ballad: [
    { label: 'Intro Sepi', sectionKind: 'intro', ratio: 0.14, energy01: 0.28, worldMapId: 'salju', setpieceId: 'bedroom_window', action: 'sit_think', weather: 'rain_soft', colorGrade: 'sad_rain_blue', camera: 'wide_establishing' },
    { label: 'Verse 1', sectionKind: 'verse', ratio: 0.18, energy01: 0.44, worldMapId: 'lembah_sakura', action: 'walk_sad', duoAction: 'duo_walk', weather: 'sakura_petals', colorGrade: 'warm_sunset', camera: 'side_track' },
    { label: 'Chorus 1', sectionKind: 'chorus', ratio: 0.22, energy01: 0.86, worldMapId: 'festival_lampion', action: 'sway_sing', weather: 'lantern_rise', colorGrade: 'warm_sunset', camera: 'orbit_chorus' },
    { label: 'Bridge Memori', sectionKind: 'bridge', ratio: 0.16, energy01: 0.56, worldMapId: 'pesisir', setpieceId: 'train_sunset', action: 'look_sky', duoAction: 'duo_apart', weather: 'dust_golden', colorGrade: 'monochrome_film', camera: 'over_shoulder' },
    { label: 'Final Chorus', sectionKind: 'chorus', ratio: 0.18, energy01: 0.94, worldMapId: 'teluk_aurora', action: 'run_dramatic', weather: 'snow_drift', colorGrade: 'cyber_neon', camera: 'low_hero' },
    { label: 'Outro Resolusi', sectionKind: 'outro', ratio: 0.12, energy01: 0.3, worldMapId: 'pesisir', setpieceId: 'wooden_pier', action: 'sit_bench', weather: 'dust_golden', colorGrade: 'warm_sunset', camera: 'wide_establishing' },
  ],
  night_drive_arc: [
    { label: 'Intro Kota', sectionKind: 'intro', ratio: 0.15, energy01: 0.36, worldMapId: 'kota_cyberpunk', action: 'sit_bench', weather: 'rain_soft', colorGrade: 'cyber_neon', camera: 'wide_establishing' },
    { label: 'Verse Drive', sectionKind: 'verse', ratio: 0.2, energy01: 0.55, worldMapId: 'sirkuit', action: 'drive_cruise', weather: 'none', colorGrade: 'cyber_neon', camera: 'car_side_rig' },
    { label: 'Chorus Neon', sectionKind: 'chorus', ratio: 0.22, energy01: 0.9, worldMapId: 'kota_cyberpunk', action: 'car_window_view', weather: 'rain_soft', colorGrade: 'cyber_neon', camera: 'orbit_chorus' },
    { label: 'Bridge Kafe', sectionKind: 'bridge', ratio: 0.15, energy01: 0.48, worldMapId: 'hutan_kunang', setpieceId: 'night_cafe', action: 'sit_think', duoAction: 'duo_apart', weather: 'dust_golden', colorGrade: 'warm_sunset', camera: 'over_shoulder' },
    { label: 'Final Drive', sectionKind: 'chorus', ratio: 0.16, energy01: 0.92, worldMapId: 'kota_mini', action: 'drive_cruise', weather: 'lantern_rise', colorGrade: 'warm_sunset', camera: 'low_hero' },
    { label: 'Outro Fajar', sectionKind: 'outro', ratio: 0.12, energy01: 0.32, worldMapId: 'pesisir', action: 'look_sky', weather: 'dust_golden', colorGrade: 'clean_daylight', camera: 'wide_establishing' },
  ],
  cinematic_climax: [
    { label: 'Intro Sunyi', sectionKind: 'intro', ratio: 0.12, energy01: 0.25, worldMapId: 'gunung', action: 'look_sky', weather: 'snow_drift', colorGrade: 'sad_rain_blue', camera: 'wide_establishing' },
    { label: 'Verse Awal', sectionKind: 'verse', ratio: 0.18, energy01: 0.5, worldMapId: 'padang', action: 'walk_normal', duoAction: 'duo_walk', weather: 'dust_golden', colorGrade: 'clean_daylight', camera: 'side_track' },
    { label: 'Chorus 1', sectionKind: 'chorus', ratio: 0.22, energy01: 0.88, worldMapId: 'jembatan_senja', action: 'sway_sing', weather: 'sakura_petals', colorGrade: 'warm_sunset', camera: 'low_hero' },
    { label: 'Bridge Panggung', sectionKind: 'bridge', ratio: 0.16, energy01: 0.62, worldMapId: 'hutan_kunang', setpieceId: 'acoustic_stage', action: 'sway_sing', weather: 'lantern_rise', colorGrade: 'monochrome_film', camera: 'over_shoulder' },
    { label: 'Klimaks', sectionKind: 'chorus', ratio: 0.2, energy01: 0.98, worldMapId: 'teluk_aurora', action: 'run_dramatic', weather: 'lantern_rise', colorGrade: 'cyber_neon', camera: 'orbit_chorus' },
    { label: 'Outro Damai', sectionKind: 'outro', ratio: 0.12, energy01: 0.3, worldMapId: 'lembah_sakura', action: 'sit_bench', weather: 'sakura_petals', colorGrade: 'warm_sunset', camera: 'wide_establishing' },
  ],
  old_reunion: [
    { label: 'Intro Halte', sectionKind: 'intro', ratio: 0.15, energy01: 0.3, worldMapId: 'kota_mini', setpieceId: 'bus_stop_rain', action: 'check_watch', duoAction: 'duo_awkward_meet', weather: 'rain_soft', colorGrade: 'sad_rain_blue', camera: 'wide_establishing' },
    { label: 'Verse Kenangan', sectionKind: 'verse', ratio: 0.18, energy01: 0.45, worldMapId: 'lembah_sakura', action: 'look_photo', duoAction: 'duo_quiet_bench', weather: 'sakura_petals', colorGrade: 'warm_sunset', camera: 'side_track' },
    { label: 'Chorus Kafe', sectionKind: 'chorus', ratio: 0.21, energy01: 0.78, worldMapId: 'hutan_kunang', setpieceId: 'night_cafe', action: 'sip_coffee', duoAction: 'duo_cafe_date', weather: 'dust_golden', colorGrade: 'warm_sunset', camera: 'over_shoulder' },
    { label: 'Bridge Taman', sectionKind: 'bridge', ratio: 0.16, energy01: 0.56, worldMapId: 'padang', setpieceId: 'night_park', action: 'walk_normal', duoAction: 'duo_walk', weather: 'lantern_rise', colorGrade: 'warm_sunset', camera: 'dolly_push' },
    { label: 'Final Peluk', sectionKind: 'chorus', ratio: 0.18, energy01: 0.88, worldMapId: 'festival_lampion', action: 'smile_ahead', duoAction: 'duo_hug', weather: 'lantern_rise', colorGrade: 'warm_sunset', camera: 'orbit_chorus' },
    { label: 'Outro Pulang', sectionKind: 'outro', ratio: 0.12, energy01: 0.32, worldMapId: 'pesisir', setpieceId: 'sunset_pier', action: 'stand_pier', duoAction: 'duo_hold_hands', weather: 'dust_golden', colorGrade: 'clean_daylight', camera: 'wide_establishing' },
  ],
  heartbreak_rise: [
    { label: 'Intro Hujan', sectionKind: 'intro', ratio: 0.14, energy01: 0.24, worldMapId: 'kota_terbengkalai', setpieceId: 'rooftop_rain', action: 'drop_umbrella', duoAction: 'duo_walk_away', weather: 'rain_soft', colorGrade: 'sad_rain_blue', camera: 'low_hero' },
    { label: 'Verse Luka', sectionKind: 'verse', ratio: 0.18, energy01: 0.42, worldMapId: 'salju', action: 'tear_letter', duoAction: 'duo_back_to_back', weather: 'snow_drift', colorGrade: 'monochrome_film', camera: 'over_shoulder' },
    { label: 'Chorus Lepas', sectionKind: 'chorus', ratio: 0.22, energy01: 0.84, worldMapId: 'gunung', action: 'shout_sky', weather: 'rain_soft', colorGrade: 'sad_rain_blue', camera: 'orbit_chorus' },
    { label: 'Bridge Tenang', sectionKind: 'bridge', ratio: 0.16, energy01: 0.48, worldMapId: 'darat', setpieceId: 'apartment_balcony', action: 'open_curtain', weather: 'dust_golden', colorGrade: 'warm_sunset', camera: 'dolly_push' },
    { label: 'Final Bangkit', sectionKind: 'chorus', ratio: 0.18, energy01: 0.94, worldMapId: 'pesisir', action: 'run_dramatic', weather: 'sakura_petals', colorGrade: 'clean_daylight', camera: 'low_hero' },
    { label: 'Outro Cerah', sectionKind: 'outro', ratio: 0.12, energy01: 0.36, worldMapId: 'padang', action: 'stretch_sunrise', weather: 'dust_golden', colorGrade: 'clean_daylight', camera: 'crane_reveal' },
  ],
  summer_holiday: [
    { label: 'Intro Berangkat', sectionKind: 'intro', ratio: 0.14, energy01: 0.48, worldMapId: 'pesisir', action: 'pack_suitcase', duoAction: 'duo_road_trip', weather: 'dust_golden', colorGrade: 'clean_daylight', camera: 'wide_establishing' },
    { label: 'Verse Drive', sectionKind: 'verse', ratio: 0.18, energy01: 0.64, worldMapId: 'padang', action: 'drive_cruise', duoAction: 'duo_motor_ride', weather: 'none', colorGrade: 'clean_daylight', camera: 'car_side_rig' },
    { label: 'Chorus Pantai', sectionKind: 'chorus', ratio: 0.22, energy01: 0.92, worldMapId: 'pesisir', action: 'kick_sand', duoAction: 'duo_picnic', weather: 'dust_golden', colorGrade: 'clean_daylight', camera: 'orbit_chorus' },
    { label: 'Bridge Sore', sectionKind: 'bridge', ratio: 0.16, energy01: 0.6, worldMapId: 'lembah_sakura', action: 'take_photo', duoAction: 'duo_selfie', weather: 'sakura_petals', colorGrade: 'warm_sunset', camera: 'side_track' },
    { label: 'Final Kembang', sectionKind: 'chorus', ratio: 0.18, energy01: 0.94, worldMapId: 'festival_lampion', action: 'hold_sparkler', duoAction: 'duo_campfire', weather: 'lantern_rise', colorGrade: 'warm_sunset', camera: 'low_hero' },
    { label: 'Outro Bintang', sectionKind: 'outro', ratio: 0.12, energy01: 0.4, worldMapId: 'teluk_aurora', action: 'look_sky', duoAction: 'duo_stargaze', weather: 'none', colorGrade: 'cyber_neon', camera: 'crane_reveal' },
  ],
  sunset_confession: [
    { label: 'Intro Surat', sectionKind: 'intro', ratio: 0.14, energy01: 0.32, worldMapId: 'lembah_sakura', setpieceId: 'bedroom_window', action: 'write_letter', weather: 'sakura_petals', colorGrade: 'warm_sunset', camera: 'over_shoulder' },
    { label: 'Verse Jalan', sectionKind: 'verse', ratio: 0.18, energy01: 0.5, worldMapId: 'padang', action: 'pick_flower', duoAction: 'duo_give_flower', weather: 'dust_golden', colorGrade: 'warm_sunset', camera: 'side_track' },
    { label: 'Chorus Dermaga', sectionKind: 'chorus', ratio: 0.22, energy01: 0.84, worldMapId: 'pesisir', setpieceId: 'sunset_pier', action: 'sway_sing', duoAction: 'duo_watch_sunset', weather: 'dust_golden', colorGrade: 'warm_sunset', camera: 'orbit_chorus' },
    { label: 'Bridge Dekat', sectionKind: 'bridge', ratio: 0.16, energy01: 0.54, worldMapId: 'kota_mini', setpieceId: 'apartment_balcony', action: 'place_ring', duoAction: 'duo_share_scarf', weather: 'lantern_rise', colorGrade: 'warm_sunset', camera: 'dolly_push' },
    { label: 'Final Jawab', sectionKind: 'chorus', ratio: 0.18, energy01: 0.92, worldMapId: 'festival_lampion', action: 'release_lantern', duoAction: 'duo_slow_dance', weather: 'lantern_rise', colorGrade: 'warm_sunset', camera: 'low_hero' },
    { label: 'Outro Janji', sectionKind: 'outro', ratio: 0.12, energy01: 0.34, worldMapId: 'pesisir', setpieceId: 'wooden_pier', action: 'smile_ahead', duoAction: 'duo_hold_hands', weather: 'sakura_petals', colorGrade: 'warm_sunset', camera: 'wide_establishing' },
  ],
};
