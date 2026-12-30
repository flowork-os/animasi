import { GLOBAL_LANGUAGES, type GlobalLangCode } from './languages.ts';
import type { SceneThemeEffect } from './themes.ts';

export interface BirthdaySettings {
  active: boolean;
  childName: string;
  vehicleColor: string;
  cakeMessage: string;
  autoSpell: boolean;
}

export interface BrandingSettings {
  enabled: boolean;
  channelName: string;
  watermarkText: string;
  showWatermark: boolean;
  showCta: boolean;
  logoDataUrl?: string | null;
  ctaText: string;
  primaryColor: string;
  accentColor: string;
  domainText?: string;
  domainGlowColor?: string;
  neonGlowEnabled?: boolean;
}

export interface ChatQueueItem {
  id: string;
  author: string;
  viewer?: string;
  command: string;
  payload: string;
  word?: string;
  receivedAt: number;
}

export interface DirectorKeyframe {
  t: number;
  event: 'camera' | 'weather' | 'time' | 'edu' | 'music' | 'theme' | 'mode' | 'custom' | string;
  value: string;
}

export interface DirectorScript {
  version?: number;
  name?: string;
  title?: string;
  createdAt?: string;
  lang: GlobalLangCode;
  durationSec: number;
  keyframes: DirectorKeyframe[];
}

export interface CountingDropState {
  active: boolean;
  count: number;
  target: number;
  elapsedSec: number;
  nextDropAt: number;
  burstDone: boolean;
  completed: boolean;
}

export interface BatchShortItem {
  id: string;
  title: string;
  word: string;
  filename?: string;
  lang: GlobalLangCode;
  theme: SceneThemeEffect;
  durationSec: number;
}

const BRANDING_KEY = 'flow_branding_settings_v1';

export function loadBrandingSettings(): BrandingSettings {
  const defaults: BrandingSettings = {
    enabled: false,
    channelName: 'FLOW-ANIMATION',
    watermarkText: '',
    showWatermark: false,
    showCta: false,
    logoDataUrl: null,
    ctaText: 'LIKE & SUBSCRIBE!',
    primaryColor: '#f59e0b',
    accentColor: '#38bdf8',
    domainText: '',
    domainGlowColor: '#38bdf8',
    neonGlowEnabled: false,
  };
  try {
    const raw = localStorage.getItem(BRANDING_KEY);
    if (raw) return { ...defaults, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return defaults;
}

export function saveBrandingSettings(settings: BrandingSettings): void {
  try {
    localStorage.setItem(BRANDING_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function getBirthdaySafeName(nameOrSettings: string | BirthdaySettings): string {
  const raw = typeof nameOrSettings === 'string' ? nameOrSettings : nameOrSettings?.childName;
  return String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, 14) || 'FRIEND';
}

export function buildBirthdayBanner(nameOrSettings: string | BirthdaySettings, lang: GlobalLangCode = 'en'): string {
  const safe = getBirthdaySafeName(nameOrSettings);
  const tmpl = GLOBAL_LANGUAGES[lang]?.birthdayTemplate ?? GLOBAL_LANGUAGES.en.birthdayTemplate;
  return tmpl(safe);
}

export function checkColorSortMatch(carColorKey: string, garageColorKey: string): { matched: boolean; colorKey: string } {
  const key = String(garageColorKey || '').toLowerCase();
  return { matched: String(carColorKey || '').toLowerCase() === key, colorKey: key };
}

export function createCountingDropState(activeOrTarget: boolean | number = false): CountingDropState {
  const active = typeof activeOrTarget === 'boolean' ? activeOrTarget : false;
  const target = typeof activeOrTarget === 'number' ? Math.max(1, activeOrTarget) : 10;
  return { active, count: 0, target, elapsedSec: 0, nextDropAt: 0.4, burstDone: false, completed: false };
}

export function stepCountingDrop(
  state: CountingDropState,
  dt: number,
  intervalSec = 1.4,
): {
  next: CountingDropState;
  state: CountingDropState;
  dropped: boolean;
  spawnedNumber: number | null;
  burstNow: boolean;
  resetNow: boolean;
} {
  if (!state.active) {
    return { next: state, state, dropped: false, spawnedNumber: null, burstNow: false, resetNow: false };
  }
  const elapsedSec = (state.elapsedSec ?? 0) + Math.max(0, dt);
  if (state.completed) {
    if (elapsedSec >= state.nextDropAt + 2.6) {
      const resetState: CountingDropState = { active: true, count: 0, target: state.target, elapsedSec: 0, nextDropAt: 0.5, burstDone: false, completed: false };
      return { next: resetState, state: resetState, dropped: false, spawnedNumber: null, burstNow: false, resetNow: true };
    }
    const waiting = { ...state, elapsedSec };
    return { next: waiting, state: waiting, dropped: false, spawnedNumber: null, burstNow: false, resetNow: false };
  }
  if (elapsedSec < state.nextDropAt) {
    const advancing = { ...state, elapsedSec };
    return { next: advancing, state: advancing, dropped: false, spawnedNumber: null, burstNow: false, resetNow: false };
  }
  const nextCount = state.count + 1;
  const completed = nextCount >= state.target;
  const burstNow = completed && !state.burstDone;
  const next: CountingDropState = { ...state, count: nextCount, elapsedSec, nextDropAt: elapsedSec + intervalSec, burstDone: completed ? true : state.burstDone, completed };
  return { next, state: next, dropped: true, spawnedNumber: nextCount, burstNow, resetNow: false };
}

export function computeRescueStoryFrame(
  elapsedSec: number,
  anchorOrLang: { x: number; z: number } | GlobalLangCode = { x: 0, z: -2 },
): {
  act: 1 | 2 | 3; actIndex: 0 | 1 | 2; subtitle: string; progress: number;
  strandedPos: { x: number; z: number }; rescuerPos: { x: number; z: number };
  rescuerYaw: number; cableActive: boolean;
} {
  const anchor = typeof anchorOrLang === 'object' ? anchorOrLang : { x: 0, z: -2 };
  const lang: GlobalLangCode = typeof anchorOrLang === 'string' ? anchorOrLang : 'en';
  const cycle = elapsedSec % 24;
  const strandedX = anchor.x - 3.5;
  const strandedZ = anchor.z;
  if (cycle < 8) {
    const p = cycle / 8;
    return { act: 1, actIndex: 0, subtitle: lang === 'id' ? 'Darurat! Api menyala, panggil Truk Pemadam!' : 'Emergency! Call the Fire Truck!', progress: p, strandedPos: { x: strandedX, z: strandedZ }, rescuerPos: { x: anchor.x + 22 - p * 18, z: anchor.z }, rescuerYaw: Math.PI / 2, cableActive: false };
  }
  if (cycle < 16) {
    const p = (cycle - 8) / 8;
    return { act: 2, actIndex: 1, subtitle: lang === 'id' ? 'Tim penyelamat melaju ke lokasi!' : 'Rescue team rushing to the scene!', progress: p, strandedPos: { x: strandedX + p * 6, z: strandedZ }, rescuerPos: { x: anchor.x + 4 + p * 6, z: anchor.z }, rescuerYaw: -Math.PI / 2, cableActive: true };
  }
  const p = (cycle - 16) / 8;
  return { act: 3, actIndex: 2, subtitle: lang === 'id' ? 'Hebat! Semua berhasil diselamatkan!' : 'Awesome! Everyone is saved!', progress: p, strandedPos: { x: strandedX + 6 + p * 10, z: strandedZ }, rescuerPos: { x: anchor.x + 10 + p * 10, z: anchor.z }, rescuerYaw: -Math.PI / 2, cableActive: true };
}

export function serializeDirectorScript(script: DirectorScript): string {
  return JSON.stringify(script, null, 2);
}

export function validateDirectorScript(raw: unknown): DirectorScript | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.keyframes)) return null;
  const name = String(obj.name ?? obj.title ?? 'Director Script');
  return {
    name,
    title: String(obj.title ?? name),
    lang: (String(obj.lang ?? 'en') in GLOBAL_LANGUAGES ? String(obj.lang) : 'en') as GlobalLangCode,
    durationSec: Number(obj.durationSec ?? 30),
    keyframes: obj.keyframes as DirectorKeyframe[],
  };
}

export function parseLiveChatCommands(text: string): ChatQueueItem[] {
  const lines = String(text || '').split('\n').map((l) => l.trim()).filter(Boolean);
  const out: ChatQueueItem[] = [];
  for (let i = 0; i < lines.length; i++) {
    const [authorPart, msgPart] = lines[i].includes(':') ? lines[i].split(':', 2) : ['Viewer', lines[i]];
    const match = (msgPart ?? '').trim().match(/^!([a-z]+)\s*(.*)$/i);
    if (match) {
      const author = authorPart.trim() || 'Viewer';
      const payload = (match[2] ?? '').trim();
      out.push({ id: `chat_${Date.now()}_${i}`, author, viewer: author, command: match[1].toLowerCase(), payload, word: payload, receivedAt: Date.now() });
    }
  }
  return out;
}

export function buildBatchShortsQueue(
  rawWords: string,
  langOrSec: GlobalLangCode | number = 'en',
  durationOrCelebrate = 28,
): BatchShortItem[] {
  const words = String(rawWords || '').split(/[\n,;]+/).map((w) => w.trim().toUpperCase()).filter(Boolean);
  const lang: GlobalLangCode = typeof langOrSec === 'string' ? langOrSec : 'en';
  const themes: SceneThemeEffect[] = ['confetti', 'sparkles', 'petals', 'fireflies', 'snow'];
  return words.map((word, idx) => {
    const durationSec = typeof langOrSec === 'number'
      ? Math.max(8, Math.round(word.length * langOrSec + durationOrCelebrate + 4))
      : durationOrCelebrate;
    return {
      id: `short_${idx}_${word}`,
      title: `${word} (${lang.toUpperCase()})`,
      word,
      filename: `short_${word.toLowerCase()}.mp4`,
      lang,
      theme: themes[idx % themes.length],
      durationSec,
    };
  });
}
