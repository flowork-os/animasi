export type EpisodeLang = 'id' | 'en';
export type EpisodeFormatPreset = 'short_9_16' | 'long_16_9';
export type AutoEduSingleMode = 'guess_sound' | 'colors' | 'az' | 'shapes' | 'quiz';
export type AutoEduMode = AutoEduSingleMode | 'marathon';

export const ALL_AUTO_EDU_SINGLE_MODES: readonly AutoEduSingleMode[] = [
  'guess_sound',
  'colors',
  'az',
  'shapes',
  'quiz',
];

export const MODE_MAP_POOLS: Record<AutoEduSingleMode, readonly string[]> = {
  guess_sound: ['padang', 'ladang', 'kota_mini', 'pesisir', 'taman_dino', 'lembah_sakura'],
  colors: ['parade_warna', 'kota_mini', 'padang', 'pesisir', 'sirkuit', 'festival_lampion'],
  az: ['padang', 'kota_mini', 'lembah_sakura', 'taman_dino', 'ladang', 'sirkuit'],
  shapes: ['padang', 'kota_mini', 'tanjakan_bola', 'pesisir', 'festival_lampion', 'salju'],
  quiz: ['padang', 'ladang', 'kota_mini', 'taman_dino', 'pesisir', 'kebun_traktor'],
};

export const WEATHER_POOL = ['none', 'sunny', 'confetti', 'sparkles', 'petals', 'fireflies', 'rain', 'snow'] as const;
export const TIME_POOL = ['siang', 'sore', 'senja', 'pagi'] as const;
export const CAMERA_POOL = ['orbit', 'follow', 'wide', 'hero', 'flyby'] as const;
export const ACTOR_POOL = ['sport_car', 'suv_offroad', 'pickup_raptor', 'city_bus', 'farm_tractor', 'dump_truck', 'monster_truck', 'police_car'] as const;

export interface EpisodeFingerprint {
  hash: string;
  mode: AutoEduMode;
  format: EpisodeFormatPreset;
  lang: EpisodeLang;
  mapId: string;
  actorId: string;
  weather: string;
  timeOfDay: string;
  cameraStyle: string;
  answerSlots: number[];
  seed: number;
  createdAtMs: number;
}

export interface GeneratedEpisodeSpec {
  seed: number;
  seedCode: string;
  title: string;
  mode: AutoEduMode;
  activeModes: AutoEduSingleMode[];
  format: EpisodeFormatPreset;
  lang: EpisodeLang;
  mapId: string;
  actorId: string;
  weather: string;
  timeOfDay: string;
  cameraStyle: string;
  answerSlots: number[];
  roundCount: number;
  fingerprint: EpisodeFingerprint;
}
