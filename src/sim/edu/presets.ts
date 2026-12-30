import type { AudioPresetId, AudioSettings, QualityLevel, WordPlaylist } from '../types.ts';

export interface AudioPresetDef {
  id: AudioPresetId;
  label: string;
  description: string;
  patch: Partial<AudioSettings>;
}

export const AUDIO_PRESETS: AudioPresetDef[] = [
  {
    id: 'fokus_ejaan',
    label: 'Fokus Ejaan',
    description: 'Suara ejaan & huruf paling jernih, musik lembut',
    patch: { masterVolume: 0.9, musicVolume: 0.35, engineVolume: 0.14, sfxVolume: 0.9, ambientVolume: 0.06, autoDucking: true },
  },
  {
    id: 'musik_ceria',
    label: 'Musik Ceria',
    description: 'Musik latar dominan ramah anak (85% / 15%)',
    patch: { masterVolume: 0.85, musicVolume: 0.85, engineVolume: 0.15, sfxVolume: 0.55, ambientVolume: 0.08, autoDucking: true, loopMusic: true },
  },
  {
    id: 'balap_realistis',
    label: 'Balap Realistis',
    description: 'Deru mesin & efek tabrakan maksimal',
    patch: { masterVolume: 0.85, musicVolume: 0.28, engineVolume: 0.72, sfxVolume: 0.88, ambientVolume: 0.24, autoDucking: true },
  },
];

export const WORD_PLAYLISTS_STORAGE_KEY = 'terradrive_word_playlists_v1';

export const DEFAULT_WORD_PLAYLISTS: WordPlaylist[] = [
  { id: 'nama_anak', name: 'Nama Anak', words: ['ARKA', 'CAVA', 'SHANON', 'BUDI'], rawInput: 'ARKA,CAVA,SHANON,BUDI', builtIn: true },
  { id: 'hewan', name: 'Hewan', words: ['CAT', 'DOG', 'COW', 'LION', 'DUCK', 'FROG'], rawInput: 'CAT,DOG,COW,LION,DUCK,FROG', builtIn: true },
  { id: 'buah', name: 'Buah', words: ['APPLE', 'MANGO', 'GRAPE', 'MELON', 'BANANA'], rawInput: 'APPLE,MANGO,GRAPE,MELON,BANANA', builtIn: true },
  { id: 'warna', name: 'Warna', words: ['RED', 'BLUE', 'GREEN', 'YELLOW', 'PINK', 'ORANGE'], rawInput: 'RED,BLUE,GREEN,YELLOW,PINK,ORANGE', builtIn: true },
  { id: 'benda', name: 'Benda', words: ['CAR', 'BUS', 'TRUCK', 'BALL', 'STAR', 'BOOK'], rawInput: 'CAR,BUS,TRUCK,BALL,STAR,BOOK', builtIn: true },
];

const UNSAFE_WORD_PATTERNS = [
  'FUCK', 'SHIT', 'BITCH', 'ASSHOLE', 'DAMN', 'DICK', 'PUSSY', 'PORN', 'SEX',
  'NUDE', 'KILL', 'MURDER', 'DEAD', 'DRUG', 'WEED', 'NAZI', 'HITLER', 'ANJING',
  'BABI', 'BANGSAT', 'KONTOL', 'MEMEK', 'NGENTOT', 'PEPEK', 'TOLOL', 'GOBLOK',
  'BODOH', 'JEMBUT', 'LONTE', 'BAJINGAN', 'KAMPRET', 'TAI', 'ASU',
];

export function filterKidsSafeWords(raw: string): { safeRaw: string; words: string[]; blocked: string[] } {
  const tokens = raw.split(/[,;\n]+/).map((t) => t.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 12)).filter(Boolean);
  const words: string[] = [];
  const blocked: string[] = [];
  for (const w of tokens) {
    if (UNSAFE_WORD_PATTERNS.some((bad) => w === bad || (bad.length >= 4 && w.includes(bad)))) blocked.push(w);
    else words.push(w);
  }
  return { safeRaw: words.join(','), words, blocked };
}

export function loadWordPlaylists(): WordPlaylist[] {
  try {
    const raw = localStorage.getItem(WORD_PLAYLISTS_STORAGE_KEY);
    if (!raw) return DEFAULT_WORD_PLAYLISTS;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return DEFAULT_WORD_PLAYLISTS;
    const customs = parsed.filter(
      (p): p is WordPlaylist =>
        Boolean(p) && typeof (p as WordPlaylist).id === 'string' && typeof (p as WordPlaylist).name === 'string' &&
        typeof (p as WordPlaylist).rawInput === 'string' && !(p as WordPlaylist).builtIn,
    );
    return [...DEFAULT_WORD_PLAYLISTS, ...customs];
  } catch {
    return DEFAULT_WORD_PLAYLISTS;
  }
}

export function saveWordPlaylists(playlists: WordPlaylist[]): void {
  try {
    localStorage.setItem(WORD_PLAYLISTS_STORAGE_KEY, JSON.stringify(playlists.filter((p) => !p.builtIn)));
  } catch {
    // Ignore storage quota errors
  }
}

export const ECO_MODE_STORAGE_KEY = 'terradrive_eco_mode_v1';

export interface EcoRenderConfig {
  maxPixelRatio: number;
  shadowsEnabled: boolean;
  shadowMapSize: number;
  maxParticles: number;
  confettiScale: number;
  bubbleCount: number;
}

export function getEcoConfig(ecoEnabled: boolean, quality: QualityLevel): EcoRenderConfig {
  if (ecoEnabled) return { maxPixelRatio: 1, shadowsEnabled: false, shadowMapSize: 512, maxParticles: 24, confettiScale: 0.45, bubbleCount: 10 };
  if (quality === 'high') return { maxPixelRatio: 2, shadowsEnabled: true, shadowMapSize: 1024, maxParticles: 90, confettiScale: 1.15, bubbleCount: 28 };
  if (quality === 'low') return { maxPixelRatio: 1, shadowsEnabled: false, shadowMapSize: 512, maxParticles: 36, confettiScale: 0.65, bubbleCount: 14 };
  return { maxPixelRatio: 1.5, shadowsEnabled: true, shadowMapSize: 1024, maxParticles: 64, confettiScale: 1.0, bubbleCount: 22 };
}
