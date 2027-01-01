import type {
  VClipAction,
  VClipCameraStyle,
  VClipColorGrade,
  VClipMoodPresetId,
  VClipWeather,
} from './types.ts';
import type { VClipMoodPreset } from './presets.ts';

export interface VClipColorGradeSpec {
  id: VClipColorGrade;
  label: string;
  skyHex: string;
  fogHex: string;
  groundTint: string;
  keyHex: string;
  keyIntensity: number;
  hemiSkyHex: string;
  hemiGroundHex: string;
  hemiIntensity: number;
  rimHex: string;
  rimIntensity: number;
  overlayTint: string;
  exposure: number;
  isNight: boolean;
}

export const EXTRA_VCLIP_ACTIONS: readonly { id: VClipAction; label: string; usesCar?: boolean; duoOnly?: boolean }[] = [
  { id: 'open_gate', label: 'Membuka Pagar / Gerbang' },
  { id: 'wipe_fog_window', label: 'Menyeka Kaca Berembun' },
  { id: 'stand_rain_busstop', label: 'Berdiri di Halte Hujan' },
  { id: 'tie_shoelaces', label: 'Mengikat Tali Sepatu' },
  { id: 'turn_on_desk_lamp', label: 'Menyalakan Lampu Meja' },
  { id: 'exit_tunnel_light', label: 'Keluar Terowongan Cahaya' },
  { id: 'roll_car_window', label: 'Menurunkan Kaca Mobil', usesCar: true },
  { id: 'duo_rail_lean', label: 'Duo Bersandar Pagar Kota', duoOnly: true },
];

export const EXTRA_VCLIP_WEATHERS: readonly { id: VClipWeather; label: string }[] = [
  { id: 'heavy_storm', label: 'Hujan Deras + Kilat' },
  { id: 'morning_mist', label: 'Kabut Pagi Tipis' },
  { id: 'autumn_leaves', label: 'Daun Gugur Oranye' },
  { id: 'fireflies_night', label: 'Kunang-Kunang Malam' },
  { id: 'sunshower', label: 'Gerimis Senja (Sunshower)' },
];

export const EXTRA_VCLIP_CAMERAS: readonly { id: VClipCameraStyle; label: string }[] = [
  { id: 'dolly_zoom', label: 'Dolly Zoom (Vertigo)' },
  { id: 'pedestal_rise', label: 'Pedestal Rise' },
  { id: 'silhouette_backtrack', label: 'Silhouette Back-Track' },
  { id: 'rack_focus_closeup', label: 'Rack Focus Close-Up' },
  { id: 'topdown_drone', label: 'Top-Down Drone Drift' },
  { id: 'low_wheel_chase', label: 'Chase Cam Roda Mobil' },
  { id: 'foreground_prop_reveal', label: 'Reveal Objek Depan' },
  { id: 'low_chase_side_pan', label: 'Low Chase Side-Pan' },
  { id: 'through_object_peek', label: 'Intip Celah Objek' },
  { id: 'pullback_env_reveal', label: 'Pull-Back Reveal Peta' },
  { id: 'diagonal_leading_track', label: 'Diagonal Leading-Line' },
  { id: 'over_shoulder_follow', label: 'Over-Shoulder Follow' },
];

export const EXTRA_VCLIP_COLOR_GRADES: readonly VClipColorGradeSpec[] = [
  {
    id: 'teal_orange',
    label: 'Teal & Orange Cinema',
    skyHex: '#183845', fogHex: '#244a55', groundTint: '#2b3e42',
    keyHex: '#ff9b54', keyIntensity: 1.85,
    hemiSkyHex: '#38bdf8', hemiGroundHex: '#3f2e24', hemiIntensity: 0.78,
    rimHex: '#2dd4bf', rimIntensity: 1.65,
    overlayTint: 'rgba(16, 78, 92, 0.16)', exposure: 1.06, isNight: false,
  },
  {
    id: 'golden_honey',
    label: 'Golden Hour Honey',
    skyHex: '#6b3e26', fogHex: '#c07a44', groundTint: '#6a5136',
    keyHex: '#ffd27d', keyIntensity: 2.1,
    hemiSkyHex: '#fde68a', hemiGroundHex: '#4f3320', hemiIntensity: 0.9,
    rimHex: '#fbbf24', rimIntensity: 1.6,
    overlayTint: 'rgba(245, 166, 35, 0.14)', exposure: 1.1, isNight: false,
  },
  {
    id: 'pastel_mint',
    label: 'Pastel Mint Pagi',
    skyHex: '#7cc6bd', fogHex: '#b8e2da', groundTint: '#627c72',
    keyHex: '#f0fdf4', keyIntensity: 1.9,
    hemiSkyHex: '#a7f3d0', hemiGroundHex: '#51635e', hemiIntensity: 0.95,
    rimHex: '#99f6e4', rimIntensity: 1.1,
    overlayTint: 'rgba(110, 231, 183, 0.08)', exposure: 1.08, isNight: false,
  },
  {
    id: 'emerald_mist',
    label: 'Emerald Forest Mist',
    skyHex: '#1b3832', fogHex: '#2a5248', groundTint: '#253d34',
    keyHex: '#a7f3d0', keyIntensity: 1.35,
    hemiSkyHex: '#34d399', hemiGroundHex: '#172822', hemiIntensity: 0.78,
    rimHex: '#6ee7b7', rimIntensity: 1.4,
    overlayTint: 'rgba(16, 82, 62, 0.18)', exposure: 1.02, isNight: true,
  },
  {
    id: 'sepia_warm',
    label: 'Sepia Kenangan Hangat',
    skyHex: '#4d3b2c', fogHex: '#7c6248', groundTint: '#594738',
    keyHex: '#f3d5a5', keyIntensity: 1.65,
    hemiSkyHex: '#d6b48a', hemiGroundHex: '#3c2e22', hemiIntensity: 0.82,
    rimHex: '#fde68a', rimIntensity: 1.25,
    overlayTint: 'rgba(120, 78, 38, 0.22)', exposure: 1.03, isNight: false,
  },
];

export const EXTRA_VCLIP_MOOD_PRESETS: Readonly<Record<
  Extract<VClipMoodPresetId, 'fajar_damai' | 'midnight_ballad' | 'summer_roadtrip' | 'city_pop_90s'>,
  VClipMoodPreset
>> = {
  fajar_damai: {
    id: 'fajar_damai',
    label: 'Fajar Damai',
    subtitle: 'Pagi akustik hangat, tirai terbuka, kabut tipis & kopi pagi.',
    defaultBpm: 84,
    maps: ['lembah_sakura', 'gunung', 'hutan_kunang', 'pesisir'],
    calmActions: ['open_curtain', 'open_gate', 'sip_coffee', 'water_plant', 'tie_shoelaces', 'stand_pier', 'walk_tracks', 'walk_normal'],
    chorusActions: ['stretch_sunrise', 'smile_ahead', 'pick_flower', 'paper_plane', 'exit_tunnel_light', 'take_photo', 'paint_canvas', 'sway_sing'],
    bridgeActions: ['read_letter', 'write_letter', 'look_mirror', 'listen_headphones', 'sit_swing', 'duo_cafe_date', 'duo_watch_sunset', 'duo_picnic'],
    weather: 'morning_mist',
    colorGrade: 'pastel_mint',
    carColor: '#cbd5e1',
    swatchHex: '#6ee7b7',
  },
  midnight_ballad: {
    id: 'midnight_ballad',
    label: 'Midnight Ballad',
    subtitle: 'Balada larut malam, lampu meja hangat, hujan deras & kilat jauh.',
    defaultBpm: 72,
    maps: ['kota_terbengkalai', 'salju', 'kota_cyberpunk', 'teluk_aurora'],
    calmActions: ['turn_on_desk_lamp', 'wipe_fog_window', 'stand_rain_busstop', 'window_rain', 'sit_think', 'look_photo', 'check_watch', 'cover_face'],
    chorusActions: ['shout_sky', 'smash_guitar', 'tear_letter', 'rip_diary', 'pound_table', 'sweep_desk', 'close_door', 'hug_knees'],
    bridgeActions: ['place_ring', 'drop_umbrella', 'pack_suitcase', 'duo_argue', 'duo_back_to_back', 'duo_walk_away', 'duo_return_box', 'duo_jealous'],
    weather: 'heavy_storm',
    colorGrade: 'emerald_mist',
    carColor: '#1e293b',
    swatchHex: '#10b981',
  },
  summer_roadtrip: {
    id: 'summer_roadtrip',
    label: 'Summer Roadtrip',
    subtitle: 'Perjalanan musim panas emas, kaca mobil turun & pantai senja.',
    defaultBpm: 112,
    maps: ['pesisir', 'darat', 'gunung', 'lembah_sakura'],
    calmActions: ['roll_car_window', 'exit_tunnel_light', 'car_window_view', 'kick_sand', 'throw_stone', 'listen_headphones', 'walk_normal', 'sit_bench'],
    chorusActions: ['drive_cruise', 'run_dramatic', 'hold_sparkler', 'play_guitar_solo', 'duo_road_trip', 'duo_motor_ride', 'duo_horse_ride', 'duo_amusement_park'],
    bridgeActions: ['duo_campfire', 'duo_rowboat', 'duo_train_ride', 'duo_stargaze', 'duo_happy_wave', 'duo_selfie', 'duo_play_rain', 'duo_duet_music'],
    weather: 'sunshower',
    colorGrade: 'golden_honey',
    carColor: '#f59e0b',
    swatchHex: '#fbbf24',
  },
  city_pop_90s: {
    id: 'city_pop_90s',
    label: 'City Pop 90an',
    subtitle: 'Nuansa retro Shibuya neon, teal-orange, jalan santai & dansa malam.',
    defaultBpm: 116,
    maps: ['kota_cyberpunk', 'festival_lampion', 'darat', 'teluk_aurora'],
    calmActions: ['duo_rail_lean', 'tie_shoelaces', 'stand_rain_busstop', 'wipe_fog_window', 'open_gate', 'take_photo', 'look_mirror', 'sit_bench'],
    chorusActions: ['sway_sing', 'drive_cruise', 'roll_car_window', 'duo_slow_dance', 'duo_cinema', 'duo_birthday', 'duo_hold_hands', 'release_lantern'],
    bridgeActions: ['duo_umbrella', 'duo_share_scarf', 'duo_give_flower', 'duo_make_up', 'duo_comfort', 'duo_awkward_meet', 'duo_quiet_bench', 'duo_chase_stay'],
    weather: 'fireflies_night',
    colorGrade: 'teal_orange',
    carColor: '#06b6d4',
    swatchHex: '#2dd4bf',
  },
};
