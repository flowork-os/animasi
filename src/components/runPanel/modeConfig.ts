import {
  Gamepad2,
  HelpCircle,
  Palette,
  Route,
  Shapes,
  Swords,
  Type,
  Volume2,
} from 'lucide-react';

export type StudioMainMode = 'manual' | 'auto';
export type ManualSubMode = 'play' | 'battle';
export type AutoSubMode = 'battle' | 'track' | 'spell' | 'az' | 'shapes' | 'colors' | 'quiz' | 'guess_sound';
export type StudioSubMode = ManualSubMode | AutoSubMode;
export type AutoViewMode = 'wide' | 'top' | 'follow' | 'zone';

export interface SavedModeState {
  main: StudioMainMode;
  manualSub: ManualSubMode;
  autoSub: AutoSubMode;
}

export interface SubTabMeta<T extends StudioSubMode = StudioSubMode> {
  id: T;
  label: string;
  title: string;
  icon: typeof Gamepad2;
  activeClass: string;
  hint: string;
}

export const AUTO_VIEW_OPTIONS: Array<{ id: AutoViewMode; label: string; title: string }> = [
  { id: 'wide', label: 'Luas', title: 'Kamera panorama luas mengelilingi aksi' },
  { id: 'top', label: 'Peta', title: 'Kamera dari atas melihat seluruh peta' },
  { id: 'follow', label: 'Ikuti', title: 'Kamera mengikuti objek utama dari dekat (default)' },
  { id: 'zone', label: 'Zone', title: 'Fokus & pilih zona arena (Pojok / Samping / Tengah / Acak)' },
];

const MODE_STORAGE_KEY = 'flow_studio_mode_hierarchy_v1';

const DEFAULT_MODE_STATE: SavedModeState = {
  main: 'manual',
  manualSub: 'play',
  autoSub: 'battle',
};

export const MANUAL_SUB_TABS: Array<SubTabMeta<ManualSubMode>> = [
  {
    id: 'play',
    label: 'Bebas',
    title: 'Main Bebas (Manual / PUBG)',
    icon: Gamepad2,
    activeClass: 'bg-emerald-500/25 text-emerald-100 border-emerald-400/80',
    hint: 'Jalan sebagai Karakter, tekan [F] untuk naik/turun kendaraan mana saja.',
  },
  {
    id: 'battle',
    label: 'Tempur',
    title: 'Mode Tempur Manual (Main Sendiri)',
    icon: Swords,
    activeClass: 'bg-rose-500/25 text-rose-100 border-rose-400/80',
    hint: 'Mode Tempur kontrol sendiri pakai WASD/Panah, Space lompat & [E] tembak.',
  },
];

export const AUTO_ACTION_SUB_TABS: Array<SubTabMeta<AutoSubMode>> = [
  {
    id: 'battle',
    label: 'Tempur',
    title: 'Mode Tempur Otomatis (Auto YT)',
    icon: Swords,
    activeClass: 'bg-rose-500/25 text-rose-100 border-rose-400/80',
    hint: 'AI menggerakkan & menembak hero otomatis untuk konten YouTube.',
  },
  {
    id: 'track',
    label: 'Jalur',
    title: 'Gambar Jalur & RUN Animasi',
    icon: Route,
    activeClass: 'bg-amber-500/25 text-amber-100 border-amber-400/80',
    hint: 'Gambar jalur titik di tanah lalu jalankan animasi RUN otomatis.',
  },
];

export const AUTO_EDU_SUB_TABS: Array<SubTabMeta<AutoSubMode>> = [
  {
    id: 'spell',
    label: 'Eja Kata',
    title: 'Mode Eja Kata Otomatis',
    icon: Type,
    activeClass: 'bg-sky-500/25 text-sky-100 border-sky-400/80',
    hint: 'Pilih objek & daftar kata lalu klik Mulai Eja Kata — langsung Play.',
  },
  {
    id: 'az',
    label: 'A→Z',
    title: 'Tour Otomatis Balok A sampai Z',
    icon: Route,
    activeClass: 'bg-amber-500/25 text-amber-100 border-amber-400/80',
    hint: 'Map otomatis bersih — hanya menampilkan huruf A–Z & objek utama.',
  },
  {
    id: 'shapes',
    label: 'Shape',
    title: 'Shape Tour 10 Bentuk 3D',
    icon: Shapes,
    activeClass: 'bg-fuchsia-500/25 text-fuchsia-100 border-fuchsia-400/80',
    hint: 'Map otomatis bersih — hanya menampilkan objek 3D Shape & objek utama.',
  },
  {
    id: 'colors',
    label: 'Warna',
    title: 'Terowongan Cat Warna (Belajar Warna + TTS)',
    icon: Palette,
    activeClass: 'bg-pink-500/25 text-pink-100 border-pink-400/80',
    hint: 'Mobil melewati terowongan warna, disiram cat, berubah warna, dan TTS menyebut warnanya saat keluar.',
  },
  {
    id: 'quiz',
    label: 'Find It!',
    title: 'Kuis Interaktif Find It!',
    icon: HelpCircle,
    activeClass: 'bg-emerald-500/25 text-emerald-100 border-emerald-400/80',
    hint: 'Map otomatis bersih — objek utama berjalan sendiri mencari target kuis yang disorot.',
  },
  {
    id: 'guess_sound',
    label: 'Suara',
    title: 'Tebak Suara! (100% Auto & Anti-Duplikat)',
    icon: Volume2,
    activeClass: 'bg-amber-500/25 text-amber-100 border-amber-400/80',
    hint: '3 gerbang misteri acak + suara asli kendaraan/karakter/hewan + hitung mundur 3-2-1 otomatis.',
  },
];

export const AUTO_SUB_TABS = [...AUTO_ACTION_SUB_TABS, ...AUTO_EDU_SUB_TABS];

const VALID_AUTO_SUBS = new Set<string>(AUTO_SUB_TABS.map((t) => t.id));

export function loadSavedModeState(): SavedModeState {
  try {
    const raw = localStorage.getItem(MODE_STORAGE_KEY);
    if (!raw) return DEFAULT_MODE_STATE;
    const parsed = JSON.parse(raw) as { main?: string; manualSub?: string; autoSub?: string };
    const main: StudioMainMode = parsed.main === 'auto' ? 'auto' : 'manual';
    const manualSub: ManualSubMode = parsed.manualSub === 'battle' ? 'battle' : 'play';
    const rawAuto = parsed.autoSub === 'edu' ? 'spell' : parsed.autoSub;
    const autoSub: AutoSubMode =
      rawAuto && VALID_AUTO_SUBS.has(rawAuto) ? (rawAuto as AutoSubMode) : 'battle';
    return { main, manualSub, autoSub };
  } catch {
    return DEFAULT_MODE_STATE;
  }
}

export function persistModeState(state: SavedModeState): void {
  try {
    localStorage.setItem(MODE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}
