export type GlobalLangCode = 'en' | 'id' | 'es' | 'ar' | 'hi' | 'pt' | 'fr' | 'ja' | 'ko';

export interface GlobalLangInfo {
  code: GlobalLangCode;
  label: string;
  speechLang: string;
  bcp47: string;
  flag: string;
  ctaNameRequest: string;
  birthdayTemplate: (name: string) => string;
  requestPrefix: string;
  rescueActs: [string, string, string];
  numberWords?: string[];
  colorNames?: Record<string, string>;
  garageSortTemplate: (color: string) => string;
}

const NUMBER_WORDS_EN = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const NUMBER_WORDS_ID = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas', 'dua belas', 'tiga belas', 'empat belas', 'lima belas', 'enam belas', 'tujuh belas', 'delapan belas', 'sembilan belas', 'dua puluh'];

export const GLOBAL_LANGUAGES: Record<GlobalLangCode, GlobalLangInfo> = {
  en: { code: 'en', label: 'English', speechLang: 'en-US', bcp47: 'en-US', flag: '🇺🇸', ctaNameRequest: 'Comment your name!', birthdayTemplate: (n) => `HAPPY BIRTHDAY, ${n}!`, garageSortTemplate: (c) => `Great! ${c} car goes in the ${c} garage!`, requestPrefix: 'REQUEST:', rescueActs: ['Oh no! A car is stuck!', 'Rescue truck on the way!', 'Yay! Saved!'], numberWords: NUMBER_WORDS_EN },
  id: { code: 'id', label: 'Indonesia', speechLang: 'id-ID', bcp47: 'id-ID', flag: '🇮🇩', ctaNameRequest: 'Tulis namamu di komentar!', birthdayTemplate: (n) => `SELAMAT ULANG TAHUN, ${n}!`, garageSortTemplate: (c) => `Hebat! Mobil ${c} masuk garasi ${c}!`, requestPrefix: 'REQUEST:', rescueActs: ['Wah! Ada mobil mogok!', 'Truk penyelamat datang!', 'Hore! Berhasil diselamatkan!'], numberWords: NUMBER_WORDS_ID },
  es: { code: 'es', label: 'Español', speechLang: 'es-ES', bcp47: 'es-ES', flag: '🇪🇸', ctaNameRequest: '¡Comenta tu nombre!', birthdayTemplate: (n) => `¡FELIZ CUMPLEAÑOS, ${n}!`, garageSortTemplate: (c) => `¡Genial! Auto ${c} al garaje ${c}!`, requestPrefix: 'PETICIÓN:', rescueActs: ['¡Oh no! ¡Un auto atascado!', '¡Camión de rescate en camino!', '¡Sí! ¡Salvado!'], numberWords: NUMBER_WORDS_EN },
  ar: { code: 'ar', label: 'العربية', speechLang: 'ar-SA', bcp47: 'ar-SA', flag: '🇸🇦', ctaNameRequest: 'اكتب اسمك في التعليقات!', birthdayTemplate: (n) => `عيد ميلاد سعيد ${n}!`, garageSortTemplate: (c) => `${c}!`, requestPrefix: 'طلب:', rescueActs: ['يا إلهي! سيارة عالقة!', 'شاحنة الإنقاذ في الطريق!', 'رائع! تم الإنقاذ!'], numberWords: NUMBER_WORDS_EN },
  hi: { code: 'hi', label: 'हिन्दी', speechLang: 'hi-IN', bcp47: 'hi-IN', flag: '🇮🇳', ctaNameRequest: 'अपना नाम कमेंट करें!', birthdayTemplate: (n) => `जन्मदिन मुबारक ${n}!`, garageSortTemplate: (c) => `${c}!`, requestPrefix: 'अनुरोध:', rescueActs: ['अरे! एक गाड़ी फंस गई!', 'रेस्क्यू ट्रक आ रहा है!', 'वाह! बचा लिया!'], numberWords: NUMBER_WORDS_EN },
  pt: { code: 'pt', label: 'Português', speechLang: 'pt-BR', bcp47: 'pt-BR', flag: '🇧🇷', ctaNameRequest: 'Comente seu nome!', birthdayTemplate: (n) => `FELIZ ANIVERSÁRIO, ${n}!`, garageSortTemplate: (c) => `Ótimo! Carro ${c} na garagem ${c}!`, requestPrefix: 'PEDIDO:', rescueActs: ['Oh não! Um carro preso!', 'Caminhão de resgate a caminho!', 'Oba! Salvo!'], numberWords: NUMBER_WORDS_EN },
  fr: { code: 'fr', label: 'Français', speechLang: 'fr-FR', bcp47: 'fr-FR', flag: '🇫🇷', ctaNameRequest: 'Écris ton prénom !', birthdayTemplate: (n) => `JOYEUX ANNIVERSAIRE ${n} !`, garageSortTemplate: (c) => `Bravo ! Voiture ${c} garage ${c} !`, requestPrefix: 'DEMANDE :', rescueActs: ['Oh non ! Une voiture bloquée !', 'Dépanneuse en route !', 'Bravo ! Sauvé !'], numberWords: NUMBER_WORDS_EN },
  ja: { code: 'ja', label: '日本語', speechLang: 'ja-JP', bcp47: 'ja-JP', flag: '🇯🇵', ctaNameRequest: 'コメントに名前を書いてね！', birthdayTemplate: (n) => `お誕生日おめでとう ${n}!`, garageSortTemplate: (c) => `${c}!`, requestPrefix: 'リクエスト:', rescueActs: ['大変！車が動かない！', 'レスキュートラック出動！', 'やった！助かった！'], numberWords: NUMBER_WORDS_EN },
  ko: { code: 'ko', label: '한국어', speechLang: 'ko-KR', bcp47: 'ko-KR', flag: '🇰🇷', ctaNameRequest: '댓글에 이름을 적어줘요!', birthdayTemplate: (n) => `생일 축하해 ${n}!`, garageSortTemplate: (c) => `${c}!`, requestPrefix: '요청:', rescueActs: ['어머! 차가 멈췄어!', '구조 트럭 출동!', '야호! 구조 성공!'], numberWords: NUMBER_WORDS_EN },
};

export const GLOBAL_LANG_LIST = Object.values(GLOBAL_LANGUAGES);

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

export function getPhonicsInfo(letter: string): { letter: string; sound: string; phonetic: string; word: string; emoji: string; speechLine: string; color: string } {
  const L = String(letter || 'A').trim().toUpperCase().slice(0, 1);
  const info = PHONICS_EN[L] ?? PHONICS_EN.A;
  const palette = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7', '#ec4899'];
  const color = palette[(L.charCodeAt(0) - 65 + 26) % palette.length];
  return { letter: L, ...info, phonetic: info.sound, emoji: '⭐', speechLine: `${L} is for ${info.word}, ${info.sound}`, color };
}
