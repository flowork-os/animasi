export type CustomQuizTarget = 'both' | 'sound' | 'shadow';

export interface CustomQuizItemMeta {
  id: string;
  label: string;
  hint: string;
  soundCue: string;
  target: CustomQuizTarget;
  accentColor: string;
  hasImage: boolean;
  hasAudio: boolean;
  imageName?: string;
  audioName?: string;
  imageMime?: string;
  audioMime?: string;
  createdAt: number;
}

export interface CustomQuizItemPayload {
  label: string;
  hint?: string;
  soundCue?: string;
  target?: CustomQuizTarget;
  accentColor?: string;
  imageBlob?: Blob | null;
  audioBlob?: Blob | null;
  imageName?: string;
  audioName?: string;
}

const DEFAULT_ACCENTS = ['#38bdf8', '#f59e0b', '#22c55e', '#f43f5e', '#a855f7', '#06b6d4', '#fb923c'];

export function buildCustomQuizItemId(seed = Date.now()): string {
  const rand = Math.floor(Math.random() * 0xfffff).toString(36);
  return `cq_${seed.toString(36)}_${rand}`;
}

export function pickCustomAccentColor(index: number): string {
  return DEFAULT_ACCENTS[Math.abs(index) % DEFAULT_ACCENTS.length];
}

export function normalizeCustomQuizMeta(
  raw: Partial<CustomQuizItemMeta> & { label?: string },
  fallbackIndex = 0,
): CustomQuizItemMeta | null {
  const label = (raw.label ?? '').trim();
  if (!label) return null;
  const target: CustomQuizTarget =
    raw.target === 'sound' || raw.target === 'shadow' ? raw.target : 'both';
  return {
    id: (raw.id ?? '').trim() || buildCustomQuizItemId(),
    label: label.slice(0, 64),
    hint: (raw.hint ?? '').trim().slice(0, 96),
    soundCue: (raw.soundCue ?? '').trim().slice(0, 28) || 'CUSTOM!',
    target,
    accentColor: raw.accentColor && /^#[0-9a-f]{6}$/i.test(raw.accentColor)
      ? raw.accentColor
      : pickCustomAccentColor(fallbackIndex),
    hasImage: Boolean(raw.hasImage),
    hasAudio: Boolean(raw.hasAudio),
    imageName: raw.imageName,
    audioName: raw.audioName,
    imageMime: raw.imageMime,
    audioMime: raw.audioMime,
    createdAt: Number.isFinite(raw.createdAt) ? (raw.createdAt as number) : Date.now(),
  };
}

export function filterCustomItemsForMode(
  items: readonly CustomQuizItemMeta[],
  mode: 'sound' | 'shadow',
): CustomQuizItemMeta[] {
  return items.filter((item) => item.target === 'both' || item.target === mode);
}
