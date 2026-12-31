import type { VideoGenMode } from './types.ts';

export interface VideoGenModeMeta {
  id: VideoGenMode;
  group: 'edu' | 'action';
  labelId: string;
  labelEn: string;
  fileSlug: string;
  needsWords: boolean;
  wordPlaceholder?: string;
}

export const VIDEO_GEN_MODES: readonly VideoGenModeMeta[] = [
  {
    id: 'az',
    group: 'edu',
    labelId: 'Auto A→Z (30 Adegan Plugin)',
    labelEn: 'Auto A→Z (30 Scene Plugins)',
    fileSlug: 'auto-az',
    needsWords: false,
  },
  {
    id: 'custom_az',
    group: 'edu',
    labelId: 'Custom Kata A→Z',
    labelEn: 'Custom Word A→Z',
    fileSlug: 'custom-az',
    needsWords: true,
    wordPlaceholder: 'Contoh: KUCING, GAJAH, MOBIL',
  },
  {
    id: 'shapes',
    group: 'edu',
    labelId: 'Shape Tour (10 Bentuk 3D)',
    labelEn: 'Shape Tour (10 3D Shapes)',
    fileSlug: 'shapes',
    needsWords: false,
  },
  {
    id: 'spell',
    group: 'edu',
    labelId: 'Eja Kata (Spelling)',
    labelEn: 'Spelling Mode',
    fileSlug: 'eja-kata',
    needsWords: true,
    wordPlaceholder: 'Contoh: MOBIL, BOLA, APEL',
  },
  {
    id: 'quiz',
    group: 'edu',
    labelId: 'Kuis Find It!',
    labelEn: 'Find It! Quiz',
    fileSlug: 'find-it',
    needsWords: false,
  },
  {
    id: 'guess_sound',
    group: 'edu',
    labelId: 'Kuis Tebak Suara (Garasi Misteri)',
    labelEn: 'Guess the Sound (Mystery Garage)',
    fileSlug: 'tebak-suara',
    needsWords: false,
  },
  {
    id: 'shadow_quiz',
    group: 'edu',
    labelId: 'Kuis Tebak Bayangan 3D',
    labelEn: '3D Shadow Quiz',
    fileSlug: 'tebak-bayangan',
    needsWords: false,
  },
  {
    id: 'colors',
    group: 'edu',
    labelId: 'Belajar Warna (Terowongan Cat 3D)',
    labelEn: 'Learn Colors (Paint Tunnel)',
    fileSlug: 'warna',
    needsWords: false,
  },
  {
    id: 'garage_match',
    group: 'edu',
    labelId: 'Parkir Garasi (Fungsi / Warna / Ukuran)',
    labelEn: 'Garage Match (Role / Color / Size)',
    fileSlug: 'parkir-garasi',
    needsWords: false,
  },
  {
    id: 'convoy_order',
    group: 'edu',
    labelId: 'Konvoi Rakit (Angka / Huruf / Kata)',
    labelEn: 'Convoy Order (Numbers / Letters / Words)',
    fileSlug: 'konvoi-rakit',
    needsWords: true,
    wordPlaceholder: 'Opsional: MOBIL, BOLA (kosong = 1–5)',
  },
  {
    id: 'battle',
    group: 'action',
    labelId: 'Mode Tempur Otomatis (AI Arena)',
    labelEn: 'Auto Battle Mode (AI Arena)',
    fileSlug: 'tempur-ai',
    needsWords: false,
  },
  {
    id: 'crash_race',
    group: 'action',
    labelId: 'Stunt Crash Race (Jatuh, Terbalik & Terbakar)',
    labelEn: 'Stunt Crash Race (Flips, Crashes & Fire)',
    fileSlug: 'crash-race',
    needsWords: false,
  },
  {
    id: 'crash_edu_race',
    group: 'edu',
    labelId: 'Crash Race Edukasi (Tebak Angka / Huruf / Warna)',
    labelEn: 'Edu Crash Race (Numbers / Letters / Colors)',
    fileSlug: 'crash-edu-race',
    needsWords: false,
  },
  {
    id: 'escape_run',
    group: 'action',
    labelId: 'Escape Run (Dikejar Bola / Batu Raksasa)',
    labelEn: 'Escape Run (Giant Ball / Boulder Chase)',
    fileSlug: 'escape-run',
    needsWords: false,
  },
  {
    id: 'tug_of_war',
    group: 'action',
    labelId: 'Adu Kuat & Tarik Tambang (VS / Turnamen)',
    labelEn: 'Tug of War & Power Clash (VS / Tournament)',
    fileSlug: 'tarik-tambang',
    needsWords: false,
  },
  {
    id: 'domino_chain',
    group: 'action',
    labelId: 'Domino Chain Reaction Ekstrem',
    labelEn: 'Extreme Domino Chain Reaction',
    fileSlug: 'domino-ekstrem',
    needsWords: false,
  },
  {
    id: 'squeeze_gate',
    group: 'action',
    labelId: 'Bisa Lewat Nggak? (Celah Sempit)',
    labelEn: 'Will It Fit? (Squeeze Gate)',
    fileSlug: 'bisa-lewat',
    needsWords: false,
  },
  {
    id: 'fragile_bridge',
    group: 'action',
    labelId: 'Jembatan Rapuh (Uji Air & Lumpur)',
    labelEn: 'Fragile Bridge (Water & Mud Test)',
    fileSlug: 'jembatan-rapuh',
    needsWords: false,
  },
  {
    id: 'rescue_team',
    group: 'action',
    labelId: 'Tim Penyelamat (Cerita 3 Babak)',
    labelEn: 'Rescue Team (3-Act Story)',
    fileSlug: 'tim-penyelamat',
    needsWords: false,
  },
  {
    id: 'track',
    group: 'action',
    labelId: 'Jalur / Tur Panorama',
    labelEn: 'Scenic Track Tour',
    fileSlug: 'jalur-panorama',
    needsWords: false,
  },
];

const VCLIP_MODE_META: VideoGenModeMeta = {
  id: 'vclip',
  group: 'action',
  labelId: 'VClip Studio (Video Klip Musik)',
  labelEn: 'VClip Studio (Music Video)',
  fileSlug: 'vclip-mv',
  needsWords: false,
};

export function getVideoGenModeMeta(mode: VideoGenMode): VideoGenModeMeta {
  if (mode === 'vclip') return VCLIP_MODE_META;
  return VIDEO_GEN_MODES.find((m) => m.id === mode) ?? VIDEO_GEN_MODES[0];
}
