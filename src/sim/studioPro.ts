export type GlobalLangCode = 'en' | 'id' | 'es' | 'ar' | 'hi' | 'pt' | 'fr' | 'ja' | 'ko';

export interface GlobalLangInfo {
  code: GlobalLangCode;
  label: string;
  speechLang: string;
  flag: string;
  ctaNameRequest: string;
  birthdayTemplate: string;
  requestPrefix: string;
  rescueActs: [string, string, string];
}

export const GLOBAL_LANGUAGES: Record<GlobalLangCode, GlobalLangInfo> = {
  en: { code: 'en', label: 'English', speechLang: 'en-US', flag: '🇺🇸', ctaNameRequest: 'Comment your name!', birthdayTemplate: 'HAPPY BIRTHDAY, {NAME}!', requestPrefix: 'REQUEST:', rescueActs: ['Oh no! A car is stuck!', 'Rescue truck on the way!', 'Yay! Saved!'] },
  id: { code: 'id', label: 'Indonesia', speechLang: 'id-ID', flag: '🇮🇩', ctaNameRequest: 'Tulis namamu di komentar!', birthdayTemplate: 'SELAMAT ULANG TAHUN, {NAME}!', requestPrefix: 'REQUEST:', rescueActs: ['Wah! Ada mobil mogok!', 'Truk penyelamat datang!', 'Hore! Berhasil diselamatkan!'] },
  es: { code: 'es', label: 'Español', speechLang: 'es-ES', flag: '🇪🇸', ctaNameRequest: '¡Comenta tu nombre!', birthdayTemplate: '¡FELIZ CUMPLEAÑOS, {NAME}!', requestPrefix: 'PETICIÓN:', rescueActs: ['¡Oh no! ¡Un auto atascado!', '¡Camión de rescate en camino!', '¡Sí! ¡Salvado!'] },
  ar: { code: 'ar', label: 'العربية', speechLang: 'ar-SA', flag: '🇸🇦', ctaNameRequest: 'اكتب اسمك في التعليقات!', birthdayTemplate: 'عيد ميلاد سعيد {NAME}!', requestPrefix: 'طلب:', rescueActs: ['يا إلهي! سيارة عالقة!', 'شاحنة الإنقاذ في الطريق!', 'رائع! تم الإنقاذ!'] },
  hi: { code: 'hi', label: 'हिन्दी', speechLang: 'hi-IN', flag: '🇮🇳', ctaNameRequest: 'अपना नाम कमेंट करें!', birthdayTemplate: 'जन्मदिन मुबारक {NAME}!', requestPrefix: 'अनुरोध:', rescueActs: ['अरे! एक गाड़ी फंस गई!', 'रेस्क्यू ट्रक आ रहा है!', 'वाह! बचा लिया!'] },
  pt: { code: 'pt', label: 'Português', speechLang: 'pt-BR', flag: '🇧🇷', ctaNameRequest: 'Comente seu nome!', birthdayTemplate: 'FELIZ ANIVERSÁRIO, {NAME}!', requestPrefix: 'PEDIDO:', rescueActs: ['Oh não! Um carro preso!', 'Caminhão de resgate a caminho!', 'Oba! Salvo!'] },
  fr: { code: 'fr', label: 'Français', speechLang: 'fr-FR', flag: '🇫🇷', ctaNameRequest: 'Écris ton prénom !', birthdayTemplate: 'JOYEUX ANNIVERSAIRE {NAME} !', requestPrefix: 'DEMANDE :', rescueActs: ['Oh non ! Une voiture bloquée !', 'Dépanneuse en route !', 'Bravo ! Sauvé !'] },
  ja: { code: 'ja', label: '日本語', speechLang: 'ja-JP', flag: '🇯🇵', ctaNameRequest: 'コメントに名前を書いてね！', birthdayTemplate: 'お誕生日おめでとう {NAME}!', requestPrefix: 'リクエスト:', rescueActs: ['大変！車が動かない！', 'レスキュートラック出動！', 'やった！助かった！'] },
  ko: { code: 'ko', label: '한국어', speechLang: 'ko-KR', flag: '🇰🇷', ctaNameRequest: '댓글에 이름을 적어줘요!', birthdayTemplate: '생일 축하해 {NAME}!', requestPrefix: '요청:', rescueActs: ['어머! 차가 멈췄어!', '구조 트럭 출동!', '야호! 구조 성공!'] },
};

export const GLOBAL_LANG_LIST = Object.values(GLOBAL_LANGUAGES);

export type SceneThemeEffect =
  | 'none'
  | 'confetti'
  | 'snow'
  | 'rain'
  | 'storm'
  | 'neon_party'
  | 'rainbow_rain'
  | 'fireflies'
  | 'petals'
  | 'sparkles'
  | 'autumn';

export const THEME_EFFECT_OPTIONS: Array<{ id: SceneThemeEffect; label: string }> = [
  { id: 'none', label: 'Tanpa Efek' },
  { id: 'confetti', label: 'Konfeti Pesta' },
  { id: 'sparkles', label: 'Kilau Bintang' },
  { id: 'petals', label: 'Kelopak Sakura' },
  { id: 'fireflies', label: 'Kunang-Kunang' },
  { id: 'snow', label: 'Salju Turun' },
  { id: 'rain', label: 'Hujan Deras' },
  { id: 'storm', label: 'Badai Petir' },
  { id: 'neon_party', label: 'Pesta Neon' },
  { id: 'rainbow_rain', label: 'Hujan Pelangi' },
  { id: 'autumn', label: 'Daun Gugur' },
];

export interface ThemeEffectConfig {
  id: SceneThemeEffect;
  color: string;
  secondaryColor: string;
  count: number;
  speedY: number;
  drift: number;
  size: number;
  skyTint?: string | null;
}

export function getThemeEffectConfig(effect: SceneThemeEffect): ThemeEffectConfig {
  const map: Record<SceneThemeEffect, ThemeEffectConfig> = {
    none: { id: 'none', color: '#ffffff', secondaryColor: '#ffffff', count: 0, speedY: 0, drift: 0, size: 0 },
    confetti: { id: 'confetti', color: '#facc15', secondaryColor: '#f43f5e', count: 160, speedY: -4.2, drift: 2.2, size: 0.35 },
    sparkles: { id: 'sparkles', color: '#fef08a', secondaryColor: '#38bdf8', count: 140, speedY: 1.5, drift: 1.2, size: 0.28 },
    petals: { id: 'petals', color: '#f9a8d4', secondaryColor: '#fbcfe8', count: 150, speedY: -2.4, drift: 2.8, size: 0.32 },
    fireflies: { id: 'fireflies', color: '#bef264', secondaryColor: '#facc15', count: 110, speedY: 0.6, drift: 1.4, size: 0.25 },
    snow: { id: 'snow', color: '#f8fafc', secondaryColor: '#e0f2fe', count: 200, speedY: -3.2, drift: 1.6, size: 0.26 },
    rain: { id: 'rain', color: '#bae6fd', secondaryColor: '#38bdf8', count: 260, speedY: -18, drift: 0.5, size: 0.16 },
    storm: { id: 'storm', color: '#94a3b8', secondaryColor: '#e0f2fe', count: 320, speedY: -24, drift: 3.5, size: 0.2 },
    neon_party: { id: 'neon_party', color: '#00e5ff', secondaryColor: '#ff2bd6', count: 180, speedY: -3.0, drift: 2.4, size: 0.34 },
    rainbow_rain: { id: 'rainbow_rain', color: '#f43f5e', secondaryColor: '#38bdf8', count: 240, speedY: -16, drift: 1.0, size: 0.22 },
    autumn: { id: 'autumn', color: '#f97316', secondaryColor: '#eab308', count: 140, speedY: -2.8, drift: 2.6, size: 0.34 },
  };
  return map[effect] ?? map.none;
}

export type ThemePackId = 'sunny_kids' | 'sakura_dream' | 'cyber_neon' | 'winter_wonder' | 'volcano_action' | 'lantern_fest';

export interface ThemePackDef {
  id: ThemePackId;
  name: string;
  description: string;
  effect: SceneThemeEffect;
  timeOfDay: 'siang' | 'sore' | 'senja' | 'malam';
  accent: string;
  groundTint: string;
  skyTop: string;
  skyHorizon: string;
}

export const THEME_PACK_DEFS: ThemePackDef[] = [
  { id: 'sunny_kids', name: 'Sunny Kids', description: 'Cerah penuh warna untuk konten anak', effect: 'confetti', timeOfDay: 'siang', accent: '#f59e0b', groundTint: '#4ade80', skyTop: '#0284c7', skyHorizon: '#e0f2fe' },
  { id: 'sakura_dream', name: 'Sakura Dream', description: 'Kelopak bunga sakura sore hari', effect: 'petals', timeOfDay: 'sore', accent: '#f472b6', groundTint: '#86efac', skyTop: '#ec4899', skyHorizon: '#fce7f3' },
  { id: 'cyber_neon', name: 'Cyber Neon', description: 'Malam futuristik dengan kilau neon', effect: 'neon_party', timeOfDay: 'malam', accent: '#38bdf8', groundTint: '#0f172a', skyTop: '#09071a', skyHorizon: '#4c1d95' },
  { id: 'winter_wonder', name: 'Winter Wonder', description: 'Salju lembut dan langit es', effect: 'snow', timeOfDay: 'siang', accent: '#bae6fd', groundTint: '#f1f5f9', skyTop: '#3b82f6', skyHorizon: '#e0f2fe' },
  { id: 'volcano_action', name: 'Volcano Action', description: 'Senja dramatis untuk pertarungan epik', effect: 'fireflies', timeOfDay: 'senja', accent: '#ef4444', groundTint: '#44403c', skyTop: '#450a0a', skyHorizon: '#ea580c' },
  { id: 'lantern_fest', name: 'Lantern Fest', description: 'Festival malam hangat dengan kunang-kunang', effect: 'fireflies', timeOfDay: 'malam', accent: '#facc15', groundTint: '#1e293b', skyTop: '#0f172a', skyHorizon: '#78350f' },
];

export const GARAGE_COLOR_PALETTE: Array<{ key: string; hex: string; labelId: string; labelEn: string }> = [
  { key: 'red', hex: '#ef4444', labelId: 'Merah', labelEn: 'Red' },
  { key: 'blue', hex: '#3b82f6', labelId: 'Biru', labelEn: 'Blue' },
  { key: 'green', hex: '#22c55e', labelId: 'Hijau', labelEn: 'Green' },
  { key: 'yellow', hex: '#facc15', labelId: 'Kuning', labelEn: 'Yellow' },
  { key: 'orange', hex: '#f97316', labelId: 'Oranye', labelEn: 'Orange' },
  { key: 'purple', hex: '#a855f7', labelId: 'Ungu', labelEn: 'Purple' },
  { key: 'pink', hex: '#ec4899', labelId: 'Merah Muda', labelEn: 'Pink' },
  { key: 'cyan', hex: '#06b6d4', labelId: 'Biru Muda', labelEn: 'Cyan' },
];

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
}

export interface ChatQueueItem {
  id: string;
  author: string;
  command: string;
  payload: string;
  receivedAt: number;
}

export interface DirectorKeyframe {
  t: number;
  event: 'camera' | 'weather' | 'time' | 'edu' | 'music' | 'theme' | 'mode' | 'custom' | string;
  value: string;
}

export interface DirectorScript {
  name: string;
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
  lang: GlobalLangCode;
  theme: SceneThemeEffect;
  durationSec: number;
}

const BRANDING_KEY = 'flow_branding_settings_v1';

export function loadBrandingSettings(): BrandingSettings {
  try {
    const raw = localStorage.getItem(BRANDING_KEY);
    if (raw) {
      return {
        enabled: false,
        channelName: 'FLOW-ANIMATION',
        watermarkText: '',
        showWatermark: false,
        showCta: false,
        ctaText: 'LIKE & SUBSCRIBE!',
        primaryColor: '#f59e0b',
        accentColor: '#38bdf8',
        ...JSON.parse(raw),
      };
    }
  } catch {
    // ignore
  }
  return {
    enabled: false,
    channelName: 'FLOW-ANIMATION',
    watermarkText: '',
    showWatermark: false,
    showCta: false,
    logoDataUrl: null,
    ctaText: 'LIKE & SUBSCRIBE!',
    primaryColor: '#f59e0b',
    accentColor: '#38bdf8',
  };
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
  const clean = String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, 14);
  return clean || 'FRIEND';
}

export function buildBirthdayBanner(nameOrSettings: string | BirthdaySettings, lang: GlobalLangCode = 'en'): string {
  const safe = getBirthdaySafeName(nameOrSettings);
  const tmpl = GLOBAL_LANGUAGES[lang]?.birthdayTemplate ?? GLOBAL_LANGUAGES.en.birthdayTemplate;
  return tmpl.replace('{NAME}', safe);
}

export function checkColorSortMatch(carColorKey: string, garageColorKey: string): boolean {
  return String(carColorKey || '').toLowerCase() === String(garageColorKey || '').toLowerCase();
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
      const resetState: CountingDropState = {
        active: true,
        count: 0,
        target: state.target,
        elapsedSec: 0,
        nextDropAt: 0.5,
        burstDone: false,
        completed: false,
      };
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
  const next: CountingDropState = {
    ...state,
    count: nextCount,
    elapsedSec,
    nextDropAt: elapsedSec + intervalSec,
    burstDone: completed ? true : state.burstDone,
    completed,
  };
  return { next, state: next, dropped: true, spawnedNumber: nextCount, burstNow, resetNow: false };
}

export function computeRescueStoryFrame(
  elapsedSec: number,
  anchorOrLang: { x: number; z: number } | GlobalLangCode = { x: 0, z: -2 },
): {
  act: 1 | 2 | 3;
  actIndex: 0 | 1 | 2;
  subtitle: string;
  progress: number;
  strandedPos: { x: number; z: number };
  rescuerPos: { x: number; z: number };
  rescuerYaw: number;
  cableActive: boolean;
} {
  const anchor = typeof anchorOrLang === 'object' ? anchorOrLang : { x: 0, z: -2 };
  const lang: GlobalLangCode = typeof anchorOrLang === 'string' ? anchorOrLang : 'en';
  const cycle = elapsedSec % 24;
  const strandedX = anchor.x - 3.5;
  const strandedZ = anchor.z;
  if (cycle < 8) {
    const p = cycle / 8;
    const rx = anchor.x + 22 - p * 18;
    return {
      act: 1,
      actIndex: 0,
      subtitle: lang === 'id' ? 'Darurat! Api menyala, panggil Truk Pemadam!' : 'Emergency! Call the Fire Truck!',
      progress: p,
      strandedPos: { x: strandedX, z: strandedZ },
      rescuerPos: { x: rx, z: anchor.z },
      rescuerYaw: Math.PI / 2,
      cableActive: false,
    };
  }
  if (cycle < 16) {
    const p = (cycle - 8) / 8;
    return {
      act: 2,
      actIndex: 1,
      subtitle: lang === 'id' ? 'Tim penyelamat melaju ke lokasi!' : 'Rescue team rushing to the scene!',
      progress: p,
      strandedPos: { x: strandedX + p * 6, z: strandedZ },
      rescuerPos: { x: anchor.x + 4 + p * 6, z: anchor.z },
      rescuerYaw: -Math.PI / 2,
      cableActive: true,
    };
  }
  const p = (cycle - 16) / 8;
  return {
    act: 3,
    actIndex: 2,
    subtitle: lang === 'id' ? 'Hebat! Semua berhasil diselamatkan!' : 'Awesome! Everyone is saved!',
    progress: p,
    strandedPos: { x: strandedX + 6 + p * 10, z: strandedZ },
    rescuerPos: { x: anchor.x + 10 + p * 10, z: anchor.z },
    rescuerYaw: -Math.PI / 2,
    cableActive: true,
  };
}

const NUMBER_WORDS_EN = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const NUMBER_WORDS_ID = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas', 'dua belas', 'tiga belas', 'empat belas', 'lima belas', 'enam belas', 'tujuh belas', 'delapan belas', 'sembilan belas', 'dua puluh'];

export function getGlobalNumberWord(num: number, lang: GlobalLangCode = 'en'): string {
  const n = Math.max(0, Math.min(20, Math.round(num)));
  return lang === 'id' ? NUMBER_WORDS_ID[n] : NUMBER_WORDS_EN[n];
}

const PHONICS_EN: Record<string, { sound: string; word: string }> = {
  A: { sound: 'ah', word: 'Apple' }, B: { sound: 'buh', word: 'Bus' }, C: { sound: 'kuh', word: 'Car' },
  D: { sound: 'duh', word: 'Dog' }, E: { sound: 'eh', word: 'Elephant' }, F: { sound: 'fuh', word: 'Fire Truck' },
  G: { sound: 'guh', word: 'Giraffe' }, H: { sound: 'huh', word: 'Helicopter' }, I: { sound: 'ih', word: 'Ice' },
  J: { sound: 'juh', word: 'Jet' }, K: { sound: 'kuh', word: 'Kite' }, L: { sound: 'luh', word: 'Lion' },
  M: { sound: 'muh', word: 'Monster Truck' }, N: { sound: 'nuh', word: 'Night' }, O: { sound: 'oh', word: 'Orange' },
  P: { sound: 'puh', word: 'Plane' }, Q: { sound: 'kwuh', word: 'Queen' }, R: { sound: 'ruh', word: 'Robot' },
  S: { sound: 'suh', word: 'Star' }, T: { sound: 'tuh', word: 'Tractor' }, U: { sound: 'uh', word: 'Umbrella' },
  V: { sound: 'vuh', word: 'Van' }, W: { sound: 'wuh', word: 'Whale' }, X: { sound: 'ks', word: 'Xylophone' },
  Y: { sound: 'yuh', word: 'Yellow' }, Z: { sound: 'zuh', word: 'Zebra' },
};

export function getPhonicsInfo(letter: string): { letter: string; sound: string; word: string } {
  const L = String(letter || 'A').trim().toUpperCase().slice(0, 1);
  const info = PHONICS_EN[L] ?? PHONICS_EN.A;
  return { letter: L, ...info };
}

export function serializeDirectorScript(script: DirectorScript): string {
  return JSON.stringify(script, null, 2);
}

export function validateDirectorScript(raw: unknown): DirectorScript | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.keyframes)) return null;
  return {
    name: String(obj.name ?? 'Director Script'),
    lang: (String(obj.lang ?? 'en') in GLOBAL_LANGUAGES ? String(obj.lang) : 'en') as GlobalLangCode,
    durationSec: Number(obj.durationSec ?? 30),
    keyframes: obj.keyframes as DirectorKeyframe[],
  };
}

export function parseLiveChatCommands(text: string): ChatQueueItem[] {
  const lines = String(text || '').split('\n').map((l) => l.trim()).filter(Boolean);
  const out: ChatQueueItem[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const [authorPart, msgPart] = line.includes(':') ? line.split(':', 2) : ['Viewer', line];
    const msg = (msgPart ?? '').trim();
    const match = msg.match(/^!([a-z]+)\s*(.*)$/i);
    if (match) {
      out.push({
        id: `chat_${Date.now()}_${i}`,
        author: authorPart.trim() || 'Viewer',
        command: match[1].toLowerCase(),
        payload: (match[2] ?? '').trim(),
        receivedAt: Date.now(),
      });
    }
  }
  return out;
}

export function buildBatchShortsQueue(rawWords: string, lang: GlobalLangCode = 'en', durationSec = 28): BatchShortItem[] {
  const words = String(rawWords || '').split(/[\n,;]+/).map((w) => w.trim().toUpperCase()).filter(Boolean);
  const themes: SceneThemeEffect[] = ['confetti', 'sparkles', 'petals', 'fireflies', 'snow'];
  return words.map((word, idx) => ({
    id: `short_${idx}_${word}`,
    title: `${word} (${lang.toUpperCase()})`,
    word,
    lang,
    theme: themes[idx % themes.length],
    durationSec,
  }));
}
