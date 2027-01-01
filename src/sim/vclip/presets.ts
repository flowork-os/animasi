import type {
  VClipAction,
  VClipCameraStyle,
  VClipCharacterStyle,
  VClipColorGrade,
  VClipMapId,
  VClipMoodPresetId,
  VClipWeather,
} from './types.ts';
import {
  EXTRA_VCLIP_ACTIONS,
  EXTRA_VCLIP_CAMERAS,
  EXTRA_VCLIP_COLOR_GRADES,
  EXTRA_VCLIP_MOOD_PRESETS,
  EXTRA_VCLIP_WEATHERS,
} from './presetsExtra.ts';
import { FASE12_VCLIP_ACTIONS } from './presetsFase12.ts';
import { FASE13_VCLIP_ACTIONS } from './presetsFase13.ts';

export interface VClipMoodPreset {
  id: VClipMoodPresetId;
  label: string;
  subtitle: string;
  defaultBpm: number;
  maps: readonly VClipMapId[];
  calmActions: readonly VClipAction[];
  chorusActions: readonly VClipAction[];
  bridgeActions: readonly VClipAction[];
  weather: VClipWeather;
  colorGrade: VClipColorGrade;
  carColor: string;
  swatchHex: string;
}

export const VCLIP_MAPS: readonly { id: VClipMapId; label: string }[] = [
  { id: 'lembah_sakura', label: 'Lembah Sakura Senja' },
  { id: 'teluk_aurora', label: 'Teluk Aurora Utara' },
  { id: 'festival_lampion', label: 'Festival Lampion Malam' },
  { id: 'kota_cyberpunk', label: 'Kota Malam Neon' },
  { id: 'pesisir', label: 'Pesisir Pantai' },
  { id: 'salju', label: 'Salju & Danau Es' },
  { id: 'hutan_kunang', label: 'Hutan Kunang Mistis' },
  { id: 'kota_terbengkalai', label: 'Kota Sunyi' },
  { id: 'darat', label: 'Jalan Kota' },
  { id: 'gunung', label: 'Puncak Gunung' },
];

export const VCLIP_ACTIONS: readonly { id: VClipAction; label: string; usesCar?: boolean; duoOnly?: boolean }[] = [
  { id: 'walk_normal', label: 'Jalan Santai' },
  { id: 'walk_sad', label: 'Jalan Sedih' },
  { id: 'sit_bench', label: 'Duduk Bangku' },
  { id: 'sit_think', label: 'Duduk Termenung' },
  { id: 'look_sky', label: 'Menatap Langit' },
  { id: 'sway_sing', label: 'Nyanyi & Goyang' },
  { id: 'run_dramatic', label: 'Lari Dramatis' },
  { id: 'drive_cruise', label: 'Nyetir Mobil', usesCar: true },
  { id: 'car_window_view', label: 'Tatap Jendela Mobil', usesCar: true },
  { id: 'duo_walk', label: 'Duo Jalan Bareng', duoOnly: true },
  { id: 'duo_apart', label: 'Duo Berpisah', duoOnly: true },
  { id: 'write_letter', label: 'Menulis Surat' },
  { id: 'read_letter', label: 'Membaca Surat / Foto' },
  { id: 'window_rain', label: 'Melamun di Jendela' },
  { id: 'pick_flower', label: 'Memetik Bunga' },
  { id: 'sip_coffee', label: 'Menyeruput Kopi / Teh' },
  { id: 'smash_guitar', label: 'Banting Gitar' },
  { id: 'shout_sky', label: 'Berteriak ke Langit' },
  { id: 'drop_umbrella', label: 'Menjatuhkan Payung' },
  { id: 'pack_suitcase', label: 'Mengepak Koper' },
  { id: 'stretch_sunrise', label: 'Menyambut Sunrise' },
  { id: 'duo_argue', label: 'Duo Bertengkar', duoOnly: true },
  { id: 'duo_back_to_back', label: 'Duo Duduk Membelakangi', duoOnly: true },
  { id: 'duo_walk_away', label: 'Satu Berjalan Pergi', duoOnly: true },
  { id: 'duo_wave_goodbye', label: 'Melambaikan Tangan Berpisah', duoOnly: true },
  { id: 'duo_umbrella', label: 'Berbagi Payung Hujan', duoOnly: true },
  { id: 'duo_hold_hands', label: 'Berpegangan Tangan', duoOnly: true },
  { id: 'duo_cinema', label: 'Nonton Bioskop Bersama', duoOnly: true },
  { id: 'duo_horse_ride', label: 'Naik Kuda Bersama', duoOnly: true },
  { id: 'duo_hug', label: 'Memeluk Erat', duoOnly: true },
  { id: 'duo_motor_ride', label: 'Boncengan Motor', duoOnly: true },
  { id: 'release_lantern', label: 'Melepas Lampion' },
  { id: 'throw_stone', label: 'Melempar Batu ke Air' },
  { id: 'hug_knees', label: 'Memeluk Lutut' },
  { id: 'play_guitar_solo', label: 'Main Gitar Solo' },
  { id: 'paper_plane', label: 'Pesawat Kertas' },
  { id: 'duo_campfire', label: 'Api Unggun Berdua', duoOnly: true },
  { id: 'duo_slow_dance', label: 'Berdansa Pelan', duoOnly: true },
  { id: 'duo_give_flower', label: 'Memberi Bunga Kejutan', duoOnly: true },
  { id: 'duo_stargaze', label: 'Menatap Bintang Berdua', duoOnly: true },
  { id: 'duo_make_up', label: 'Meminta Maaf & Berbaikan', duoOnly: true },
  { id: 'look_photo', label: 'Menatap Foto Lama' },
  { id: 'tear_letter', label: 'Merobek Surat' },
  { id: 'water_plant', label: 'Menyiram Tanaman' },
  { id: 'listen_headphones', label: 'Pakai Headphone' },
  { id: 'hold_sparkler', label: 'Main Kembang Api' },
  { id: 'duo_watch_sunset', label: 'Nonton Sunset Berdua', duoOnly: true },
  { id: 'duo_share_scarf', label: 'Memakaikan Syal', duoOnly: true },
  { id: 'duo_picnic', label: 'Piknik Berdua', duoOnly: true },
  { id: 'duo_birthday', label: 'Tiup Lilin Bersama', duoOnly: true },
  { id: 'duo_comfort', label: 'Menepuk Bahu Tenang', duoOnly: true },
  { id: 'take_photo', label: 'Memotret Kamera Retro' },
  { id: 'paint_canvas', label: 'Melukis di Kanvas' },
  { id: 'sit_swing', label: 'Main Ayunan Sendirian' },
  { id: 'check_watch', label: 'Melihat Jam Menunggu' },
  { id: 'cover_face', label: 'Menutup Wajah Tertekan' },
  { id: 'duo_selfie', label: 'Foto Bareng Selfie', duoOnly: true },
  { id: 'duo_cafe_date', label: 'Ngopi di Kafe Berdua', duoOnly: true },
  { id: 'duo_duet_music', label: 'Duet Musik Berdua', duoOnly: true },
  { id: 'duo_play_rain', label: 'Main Hujan-Hujanan', duoOnly: true },
  { id: 'duo_happy_wave', label: 'Melambai Tertawa Lepas', duoOnly: true },
  { id: 'sweep_desk', label: 'Menyapu Isi Meja' },
  { id: 'pound_table', label: 'Memukul Meja Frustrasi' },
  { id: 'look_mirror', label: 'Menatap Cermin' },
  { id: 'close_door', label: 'Menutup Pintu Pergi' },
  { id: 'place_ring', label: 'Meletakkan Cincin' },
  { id: 'duo_rowboat', label: 'Naik Perahu Berdua', duoOnly: true },
  { id: 'duo_return_box', label: 'Mengembalikan Kotak Kenangan', duoOnly: true },
  { id: 'duo_awkward_meet', label: 'Bertemu Kembali Canggung', duoOnly: true },
  { id: 'duo_quiet_bench', label: 'Duduk Diam Menemani', duoOnly: true },
  { id: 'duo_chase_stay', label: 'Mengejar Yang Pergi', duoOnly: true },
  { id: 'stand_pier', label: 'Berdiri Diam di Dermaga' },
  { id: 'rip_diary', label: 'Merobek Halaman Buku' },
  { id: 'walk_tracks', label: 'Menyusuri Rel Kereta' },
  { id: 'kick_sand', label: 'Mengaduk Pasir Pantai' },
  { id: 'open_curtain', label: 'Membuka Tirai Pagi' },
  { id: 'smile_ahead', label: 'Tersenyum Lega ke Depan' },
  { id: 'duo_road_trip', label: 'Road Trip Mobil Berdua', duoOnly: true },
  { id: 'duo_train_ride', label: 'Kereta Senja Berdua', duoOnly: true },
  { id: 'duo_amusement_park', label: 'Taman Hiburan Berdua', duoOnly: true },
  { id: 'duo_jealous', label: 'Salah Paham / Cemburu', duoOnly: true },
  ...EXTRA_VCLIP_ACTIONS,
  ...FASE12_VCLIP_ACTIONS,
  ...FASE13_VCLIP_ACTIONS,
];

export const VCLIP_WEATHERS: readonly { id: VClipWeather; label: string }[] = [
  { id: 'none', label: 'Cerah Bersih' },
  { id: 'rain_soft', label: 'Hujan Sendu' },
  { id: 'sakura_petals', label: 'Kelopak Sakura' },
  { id: 'snow_drift', label: 'Salju Tipis' },
  { id: 'dust_golden', label: 'Debu Senja' },
  { id: 'lantern_rise', label: 'Lampion Melayang' },
  ...EXTRA_VCLIP_WEATHERS,
];

export const VCLIP_COLOR_GRADES: readonly {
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
  overlayTint: string; // canvas CSS tint
  exposure: number;
  isNight: boolean;
}[] = [
  {
    id: 'sad_rain_blue',
    label: 'Sad Rain Blue',
    skyHex: '#182436',
    fogHex: '#1f2e44',
    groundTint: '#2b3340',
    keyHex: '#a9c6e8',
    keyIntensity: 1.15,
    hemiSkyHex: '#5c7ca3',
    hemiGroundHex: '#1e2530',
    hemiIntensity: 0.72,
    rimHex: '#7cb7ff',
    rimIntensity: 1.35,
    overlayTint: 'rgba(18, 42, 76, 0.22)',
    exposure: 1.02,
    isNight: true,
  },
  {
    id: 'warm_sunset',
    label: 'Warm Sunset',
    skyHex: '#4f2c33',
    fogHex: '#9d5948',
    groundTint: '#59443e',
    keyHex: '#ffb074',
    keyIntensity: 2.0,
    hemiSkyHex: '#f5b08a',
    hemiGroundHex: '#3f2e34',
    hemiIntensity: 0.85,
    rimHex: '#ffd1a1',
    rimIntensity: 1.5,
    overlayTint: 'rgba(214, 118, 52, 0.14)',
    exposure: 1.08,
    isNight: false,
  },
  {
    id: 'cyber_neon',
    label: 'Night Neon',
    skyHex: '#101222',
    fogHex: '#1a1936',
    groundTint: '#1f2233',
    keyHex: '#9be7ff',
    keyIntensity: 1.25,
    hemiSkyHex: '#6366f1',
    hemiGroundHex: '#181427',
    hemiIntensity: 0.7,
    rimHex: '#f472b6',
    rimIntensity: 1.9,
    overlayTint: 'rgba(42, 20, 74, 0.18)',
    exposure: 1.12,
    isNight: true,
  },
  {
    id: 'monochrome_film',
    label: 'Film Hitam Putih',
    skyHex: '#25272b',
    fogHex: '#34383e',
    groundTint: '#36393d',
    keyHex: '#e6e8ec',
    keyIntensity: 1.5,
    hemiSkyHex: '#a1a6ae',
    hemiGroundHex: '#232528',
    hemiIntensity: 0.7,
    rimHex: '#ffffff',
    rimIntensity: 1.45,
    overlayTint: 'rgba(18, 18, 20, 0.18)',
    exposure: 1.05,
    isNight: true,
  },
  {
    id: 'clean_daylight',
    label: 'Siang Jernih',
    skyHex: '#8ab4d8',
    fogHex: '#bfd6e8',
    groundTint: '#62735c',
    keyHex: '#fff3dc',
    keyIntensity: 2.05,
    hemiSkyHex: '#d9ebfb',
    hemiGroundHex: '#5e5548',
    hemiIntensity: 0.9,
    rimHex: '#fde6bd',
    rimIntensity: 0.95,
    overlayTint: 'rgba(255, 244, 224, 0.06)',
    exposure: 1.05,
    isNight: false,
  },
  ...EXTRA_VCLIP_COLOR_GRADES,
];

export const VCLIP_CAMERAS: readonly { id: VClipCameraStyle; label: string }[] = [
  { id: 'wide_establishing', label: 'Wide Crane Sweep' },
  { id: 'side_track', label: 'Steadicam Tracking' },
  { id: 'over_shoulder', label: 'Over Shoulder Drift' },
  { id: 'low_hero', label: 'Low Hero Rise' },
  { id: 'orbit_chorus', label: 'Half-Arc Chorus' },
  { id: 'car_side_rig', label: 'Side Rig Mobil' },
  { id: 'dolly_push', label: 'Dolly Push-In' },
  { id: 'crane_reveal', label: 'Crane Boom Reveal' },
  { id: 'cockpit_hood', label: 'POV Kaca Depan' },
  { id: 'diagonal_flyby', label: 'Diagonal Flyby' },
  ...EXTRA_VCLIP_CAMERAS,
];

export const VCLIP_MOOD_PRESETS: Readonly<Record<VClipMoodPresetId, VClipMoodPreset>> = {
  galau_hujan: {
    id: 'galau_hujan',
    label: 'Galau Hujan',
    subtitle: 'Langkah pelan, bangku taman, lampu jalan hangat & rintik hujan.',
    defaultBpm: 76,
    maps: ['kota_terbengkalai', 'darat', 'salju', 'teluk_aurora'],
    calmActions: ['sit_think', 'walk_sad', 'look_sky'],
    chorusActions: ['walk_sad', 'run_dramatic', 'car_window_view'],
    bridgeActions: ['sit_bench', 'duo_apart'],
    weather: 'rain_soft',
    colorGrade: 'sad_rain_blue',
    carColor: '#374151',
    swatchHex: '#5b82b8',
  },
  senja_nostalgia: {
    id: 'senja_nostalgia',
    label: 'Senja Nostalgia',
    subtitle: 'Pantai & sakura keemasan, duduk santai lalu menyetir sore.',
    defaultBpm: 92,
    maps: ['pesisir', 'lembah_sakura', 'gunung', 'darat'],
    calmActions: ['sit_bench', 'walk_normal', 'look_sky'],
    chorusActions: ['drive_cruise', 'sway_sing', 'duo_walk'],
    bridgeActions: ['car_window_view', 'look_sky'],
    weather: 'dust_golden',
    colorGrade: 'warm_sunset',
    carColor: '#9f3b32',
    swatchHex: '#d98a54',
  },
  night_drive_neon: {
    id: 'night_drive_neon',
    label: 'Night Drive Neon',
    subtitle: 'Cruising malam kota, lampu jalan berdenyut mengikuti bass.',
    defaultBpm: 118,
    maps: ['kota_cyberpunk', 'festival_lampion', 'teluk_aurora', 'darat'],
    calmActions: ['walk_normal', 'look_sky', 'car_window_view'],
    chorusActions: ['drive_cruise', 'sway_sing', 'run_dramatic'],
    bridgeActions: ['sit_bench', 'duo_walk'],
    weather: 'lantern_rise',
    colorGrade: 'cyber_neon',
    carColor: '#1e293b',
    swatchHex: '#8b5cf6',
  },
  ceria_musim_semi: {
    id: 'ceria_musim_semi',
    label: 'Ceria Musim Semi',
    subtitle: 'Kelopak sakura gugur, jalan santai & goyang mengikuti irama.',
    defaultBpm: 108,
    maps: ['lembah_sakura', 'pesisir', 'hutan_kunang', 'festival_lampion'],
    calmActions: ['walk_normal', 'sit_bench', 'look_sky'],
    chorusActions: ['sway_sing', 'duo_walk', 'drive_cruise'],
    bridgeActions: ['look_sky', 'walk_normal'],
    weather: 'sakura_petals',
    colorGrade: 'clean_daylight',
    carColor: '#e2e8f0',
    swatchHex: '#ec7fa9',
  },
  ...EXTRA_VCLIP_MOOD_PRESETS,
};

export const VCLIP_MOOD_LIST: readonly VClipMoodPreset[] = Object.values(VCLIP_MOOD_PRESETS);

export const DEFAULT_GIRL_STYLE: VClipCharacterStyle = {
  hairColor: '#251a1c',
  outfitColor: '#c9a68b',
  accentColor: '#3f2e30',
  skinColor: '#e8c4aa',
  outfitId: 'coat',
  hatId: 'none',
  hatColor: '#3b2f2f',
  shoeId: 'boots',
  shoeColor: '#241e20',
  propId: 'none',
  propColor: '#cbd5e1',
};

export const DEFAULT_BOY_STYLE: VClipCharacterStyle = {
  hairColor: '#1b1d24',
  outfitColor: '#2d3748',
  accentColor: '#cbd5e1',
  skinColor: '#dfb597',
  outfitId: 'jacket',
  hatId: 'none',
  hatColor: '#1e293b',
  shoeId: 'sneakers',
  shoeColor: '#1e2430',
  propId: 'none',
  propColor: '#94a3b8',
};

export const DEFAULT_SAMPLE_LYRICS_ID = `Lampu jalan meredup di ujung malam
Langkahku pelan menyusuri bayangmu
Bangku ini masih menyimpan cerita
Tentang senja yang dulu terasa hangat

Biarlah hujan turun menemani rindu
Aku melaju menembus sunyi kota
Jika esok pagi langit kembali cerah
Biarlah kenangan ini tumbuh indah`;

export function getColorGradeSpec(id: VClipColorGrade) {
  return VCLIP_COLOR_GRADES.find((g) => g.id === id) ?? VCLIP_COLOR_GRADES[0];
}
