import type { ShadowQuizCandidate, ShadowQuizLang, ShadowQuizTheme } from './types.ts';

export const SHADOW_QUIZ_POOL: readonly ShadowQuizCandidate[] = [
  // Vehicles & Aircraft (distinct, iconic 3D silhouettes)
  {
    assetId: 'police_car', category: 'vehicle',
    labelId: 'Mobil Polisi', labelEn: 'Police Car',
    hintId: 'Punya lampu sirine!', hintEn: 'Has flashing sirens!',
    soundCue: 'WEE-WOO!', soundKind: 'siren', sirenKind: 'police_car', accentColor: '#3b82f6',
  },
  {
    assetId: 'fire_truck', category: 'vehicle',
    labelId: 'Truk Pemadam', labelEn: 'Fire Truck',
    hintId: 'Penyelamat si jago merah!', hintEn: 'Saves the day with water!',
    soundCue: 'NEE-NAW!', soundKind: 'siren', sirenKind: 'fire_truck', accentColor: '#ef4444',
  },
  {
    assetId: 'ambulance', category: 'vehicle',
    labelId: 'Ambulans', labelEn: 'Ambulance',
    hintId: 'Menolong orang sakit!', hintEn: 'Helps people fast!',
    soundCue: 'WEE-OO!', soundKind: 'siren', sirenKind: 'ambulance', accentColor: '#f43f5e',
  },
  {
    assetId: 'helicopter', category: 'vehicle',
    labelId: 'Helikopter', labelEn: 'Helicopter',
    hintId: 'Punya baling-baling di atas!', hintEn: 'Has spinning top blades!',
    soundCue: 'CHOP-CHOP!', soundKind: 'engine', accentColor: '#f59e0b',
  },
  {
    assetId: 'prop_plane', category: 'vehicle',
    labelId: 'Pesawat Terbang', labelEn: 'Airplane',
    hintId: 'Sayap lebar di langit!', hintEn: 'Wide wings in the sky!',
    soundCue: 'WHOOSH!', soundKind: 'engine', accentColor: '#0ea5e9',
  },
  {
    assetId: 'tank_abrams', category: 'vehicle',
    labelId: 'Tank Baja', labelEn: 'Battle Tank',
    hintId: 'Punya meriam panjang!', hintEn: 'Has a long cannon!',
    soundCue: 'BOOM!', soundKind: 'engine', accentColor: '#84cc16',
  },
  {
    assetId: 'monster_truck', category: 'vehicle',
    labelId: 'Truk Monster', labelEn: 'Monster Truck',
    hintId: 'Roda raksasa super besar!', hintEn: 'Giant monster wheels!',
    soundCue: 'VROOOM!', soundKind: 'engine', accentColor: '#f97316',
  },
  {
    assetId: 'city_bus', category: 'vehicle',
    labelId: 'Bus Kota', labelEn: 'City Bus',
    hintId: 'Panjang membawa penumpang!', hintEn: 'Long ride for everyone!',
    soundCue: 'HONK-HONK!', soundKind: 'engine', accentColor: '#dc2626',
  },
  {
    assetId: 'kapal_laut', category: 'vehicle',
    labelId: 'Kapal Laut', labelEn: 'Ocean Ship',
    hintId: 'Berlayar di lautan!', hintEn: 'Sails across the sea!',
    soundCue: 'TOOOOT!', soundKind: 'engine', accentColor: '#0284c7',
  },
  {
    assetId: 'farm_tractor', category: 'vehicle',
    labelId: 'Traktor Tani', labelEn: 'Farm Tractor',
    hintId: 'Roda belakang raksasa!', hintEn: 'Huge back wheels!',
    soundCue: 'CHUG-CHUG!', soundKind: 'engine', accentColor: '#16a34a',
  },
  // Animals (unmistakable ears, trunks, necks, wings)
  {
    assetId: 'elephant', category: 'animal',
    labelId: 'Gajah', labelEn: 'Elephant',
    hintId: 'Punya belalai panjang!', hintEn: 'Has a long trunk!',
    soundCue: 'TRUMPET!', soundKind: 'creature', accentColor: '#64748b',
  },
  {
    assetId: 'lion', category: 'animal',
    labelId: 'Singa', labelEn: 'Lion',
    hintId: 'Raja hutan bersurai!', hintEn: 'King of the jungle!',
    soundCue: 'ROOOAR!', soundKind: 'creature', accentColor: '#d97706',
  },
  {
    assetId: 'cow', category: 'animal',
    labelId: 'Sapi', labelEn: 'Cow',
    hintId: 'Penghasil susu segar!', hintEn: 'Gives us fresh milk!',
    soundCue: 'MOOO!', soundKind: 'creature', accentColor: '#334155',
  },
  {
    assetId: 'dog', category: 'animal',
    labelId: 'Anjing', labelEn: 'Dog',
    hintId: 'Sahabat yang setia!', hintEn: 'Friendly loyal pet!',
    soundCue: 'WOOF!', soundKind: 'creature', accentColor: '#b45309',
  },
  {
    assetId: 'horse', category: 'animal',
    labelId: 'Kuda', labelEn: 'Horse',
    hintId: 'Berlari cepat gagah!', hintEn: 'Runs super fast!',
    soundCue: 'NEIGH!', soundKind: 'creature', accentColor: '#7c2d12',
  },
  {
    assetId: 'sheep', category: 'animal',
    labelId: 'Domba', labelEn: 'Sheep',
    hintId: 'Bulu lembut seperti awan!', hintEn: 'Fluffy wool like a cloud!',
    soundCue: 'BAAA!', soundKind: 'creature', accentColor: '#64748b',
  },
  {
    assetId: 'cat', category: 'animal',
    labelId: 'Kucing', labelEn: 'Cat',
    hintId: 'Telinga lancip imut!', hintEn: 'Pointy cute ears!',
    soundCue: 'MEOW!', soundKind: 'creature', accentColor: '#f59e0b',
  },
  {
    assetId: 'duck', category: 'animal',
    labelId: 'Bebek', labelEn: 'Duck',
    hintId: 'Suka berenang di air!', hintEn: 'Loves to swim!',
    soundCue: 'QUACK!', soundKind: 'creature', accentColor: '#eab308',
  },
  {
    assetId: 'rooster', category: 'animal',
    labelId: 'Ayam Jantan', labelEn: 'Rooster',
    hintId: 'Berkokok pagi hari!', hintEn: 'Crows in the morning!',
    soundCue: 'KUKURUYUK!', soundKind: 'creature', accentColor: '#ef4444',
  },
  {
    assetId: 'owl', category: 'animal',
    labelId: 'Burung Hantu', labelEn: 'Owl',
    hintId: 'Mata bulat besar!', hintEn: 'Big round night eyes!',
    soundCue: 'HOO-HOO!', soundKind: 'creature', accentColor: '#92400e',
  },
  // Characters (distinct headgear, capes, horns, armor)
  {
    assetId: 'roblox_avatar', category: 'character',
    labelId: 'Karakter Roblox', labelEn: 'Block Hero',
    hintId: 'Tubuh kotak ceria!', hintEn: 'Blocky smiling hero!',
    soundCue: 'OOF-YEAH!', soundKind: 'hero', accentColor: '#0284c7',
  },
  {
    assetId: 'ninja_unit', category: 'character',
    labelId: 'Ninja Katana', labelEn: 'Ninja Warrior',
    hintId: 'Bawa pedang katana!', hintEn: 'Carries a sharp katana!',
    soundCue: 'SHING!', soundKind: 'hero', accentColor: '#6366f1',
  },
  {
    assetId: 'robot_unit', category: 'character',
    labelId: 'Robot Cyber', labelEn: 'Cyber Robot',
    hintId: 'Pahlawan baja keren!', hintEn: 'Cool armored robot!',
    soundCue: 'BEEP-BOOP!', soundKind: 'hero', accentColor: '#06b6d4',
  },
  {
    assetId: 'monster_titan', category: 'character',
    labelId: 'Monster Raksasa', labelEn: 'Titan Monster',
    hintId: 'Punya tanduk besar!', hintEn: 'Has giant horns!',
    soundCue: 'GRAAAH!', soundKind: 'hero', accentColor: '#b91c1c',
  },
  {
    assetId: 'satria_bintang', category: 'character',
    labelId: 'Satria Bintang', labelEn: 'Star Knight',
    hintId: 'Jubah & perisai bintang!', hintEn: 'Cape & star shield!',
    soundCue: 'ZAP-ZOOM!', soundKind: 'hero', accentColor: '#4f46e5',
  },
];

export function filterCandidatesByTheme(theme: ShadowQuizTheme): ShadowQuizCandidate[] {
  if (theme === 'vehicles') return SHADOW_QUIZ_POOL.filter((c) => c.category === 'vehicle');
  if (theme === 'animals') return SHADOW_QUIZ_POOL.filter((c) => c.category === 'animal');
  if (theme === 'characters') return SHADOW_QUIZ_POOL.filter((c) => c.category === 'character');
  return [...SHADOW_QUIZ_POOL];
}

export function formatCandidateLabel(candidate: ShadowQuizCandidate, lang: ShadowQuizLang): string {
  if (lang === 'id') return candidate.labelId;
  if (lang === 'en') return candidate.labelEn;
  return `${candidate.labelEn} / ${candidate.labelId}`;
}

export function formatCandidateHint(candidate: ShadowQuizCandidate, lang: ShadowQuizLang): string {
  return lang === 'en' ? candidate.hintEn : candidate.hintId;
}

export function formatRevealPraise(candidate: ShadowQuizCandidate, lang: ShadowQuizLang): string {
  if (lang === 'en') return `Awesome! It's a ${candidate.labelEn}!`;
  if (lang === 'bilingual') return `Hebat! ${candidate.labelEn} / ${candidate.labelId}!`;
  return `Hebat! Ini ${candidate.labelId}!`;
}
