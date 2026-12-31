import {
  Contrast,
  Flame,
  Gamepad2,
  HelpCircle,
  Palette,
  Route,
  Shapes,
  Swords,
  TrainFront,
  Type,
  Volume2,
  Warehouse,
} from 'lucide-react';

export type StudioMainMode = 'manual' | 'auto';
export type ManualSubMode = 'play' | 'battle';
export type AutoSubMode = 'battle' | 'crash_race' | 'track' | 'spell' | 'az' | 'shapes' | 'quiz' | 'guess_sound' | 'shadow_quiz' | 'colors' | 'garage_match' | 'convoy_order';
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
    id: 'crash_race',
    label: 'Crash Race',
    title: 'Stunt Crash Race & Show Studio (CT-1..CT-7)',
    icon: Flame,
    activeClass: 'bg-orange-500/25 text-orange-100 border-orange-400/80',
    hint: 'Pilih Crash Race (3 pembalap) atau 7 mode baru: Escape Run, Tarik Tambang, Domino, Bisa Lewat?, Jembatan Rapuh, Tim Penyelamat & Crash Edukasi.',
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
    id: 'quiz',
    label: 'Find It!',
    title: 'Kuis Interaktif Find It!',
    icon: HelpCircle,
    activeClass: 'bg-emerald-500/25 text-emerald-100 border-emerald-400/80',
    hint: 'Map otomatis bersih — objek utama berjalan sendiri mencari target kuis yang disorot.',
  },
  {
    id: 'guess_sound',
    label: 'Tebak Suara',
    title: 'Kuis Tebak Suara! Garasi Misteri',
    icon: Volume2,
    activeClass: 'bg-amber-500/25 text-amber-100 border-amber-400/80',
    hint: 'Garasi misteri tertutup memutar suara asli, lalu hitung mundur 3-2-1 dan terungkap!',
  },
  {
    id: 'shadow_quiz',
    label: 'Bayangan 3D',
    title: 'Tebak Bayangan 3D — Panggung Siluet (E7)',
    icon: Contrast,
    activeClass: 'bg-sky-500/25 text-sky-100 border-sky-400/80',
    hint: 'Panggung sorot siluet hitam 3D berputar dengan hitung mundur 3-2-1 lalu membuka model & suara asli!',
  },
  {
    id: 'colors',
    label: 'Belajar Warna',
    title: 'Belajar Warna — Terowongan Cat 3D',
    icon: Palette,
    activeClass: 'bg-fuchsia-500/25 text-fuchsia-100 border-fuchsia-400/80',
    hint: 'Kendaraan melewati terowongan cat 3D modern, berubah warna mulus lalu menyebut warna & namanya!',
  },
  {
    id: 'garage_match',
    label: 'Parkir Garasi',
    title: 'Parkir Garasi — Fungsi / Warna / Ukuran',
    icon: Warehouse,
    activeClass: 'bg-sky-500/25 text-sky-100 border-sky-400/80',
    hint: 'Kendaraan memilih bay garasi sesuai fungsi, warna, atau ukuran dengan pintu otomatis & pujian spesifik!',
  },
  {
    id: 'convoy_order',
    label: 'Konvoi Rakit',
    title: 'Konvoi Rakit — Bebas Keliling & Kata Kustom (E4)',
    icon: TrainFront,
    activeClass: 'bg-amber-500/25 text-amber-100 border-amber-400/80',
    hint: 'Kendaraan bebas keliling peta tanpa jalur tetap untuk mencari angka, huruf, atau daftar kata kustom (pisahkan koma)!',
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
