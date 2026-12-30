export type CreatureSoundKind =
  | 'songbird'
  | 'rooster'
  | 'duck'
  | 'owl'
  | 'crow'
  | 'chick'
  | 'cow'
  | 'dog'
  | 'horse'
  | 'sheep'
  | 'cat'
  | 'frog'
  | 'lion'
  | 'elephant'
  | 'wolf'
  | 'monkey';

export interface CreatureSoundProfile {
  assetId: CreatureSoundKind;
  labelId: string;
  labelEn: string;
  soundTextId: string;
  soundTextEn: string;
  emoji: string;
  family: 'bird' | 'animal' | 'wild_animal';
  badgeColor: string;
  /** True when a dedicated 3D rig exists in `src/objects/`. */
  has3dRig: boolean;
  /** True when a recorded MP3 clip exists under `public/sfx/edu/hewan/`. */
  hasVoiceClip: boolean;
  /** Approximate duration of the clue sound in seconds. */
  durationSec: number;
}

export const CREATURE_SOUND_PROFILES: Record<CreatureSoundKind, CreatureSoundProfile> = {
  // === Birds (Burung) — 6 distinct bird calls ===
  songbird: {
    assetId: 'songbird',
    labelId: 'Burung Kicau',
    labelEn: 'Songbird',
    soundTextId: 'Cit-cit-cuit!',
    soundTextEn: 'Tweet-tweet!',
    emoji: '🐦',
    family: 'bird',
    badgeColor: '#38bdf8',
    has3dRig: true,
    hasVoiceClip: false,
    durationSec: 1.35,
  },
  rooster: {
    assetId: 'rooster',
    labelId: 'Ayam Jantan',
    labelEn: 'Rooster',
    soundTextId: 'Kukuruyuk!',
    soundTextEn: 'Cock-a-doodle-doo!',
    emoji: '🐓',
    family: 'bird',
    badgeColor: '#ef4444',
    has3dRig: true,
    hasVoiceClip: false,
    durationSec: 1.55,
  },
  duck: {
    assetId: 'duck',
    labelId: 'Bebek',
    labelEn: 'Duck',
    soundTextId: 'Kwek-kwek!',
    soundTextEn: 'Quack-quack!',
    emoji: '🦆',
    family: 'bird',
    badgeColor: '#facc15',
    has3dRig: true,
    hasVoiceClip: false,
    durationSec: 1.2,
  },
  owl: {
    assetId: 'owl',
    labelId: 'Burung Hantu',
    labelEn: 'Owl',
    soundTextId: 'Hu-huu!',
    soundTextEn: 'Hoo-hoo!',
    emoji: '🦉',
    family: 'bird',
    badgeColor: '#8b5cf6',
    has3dRig: true,
    hasVoiceClip: false,
    durationSec: 1.4,
  },
  crow: {
    assetId: 'crow',
    labelId: 'Burung Gagak',
    labelEn: 'Crow',
    soundTextId: 'Kaa-kaa!',
    soundTextEn: 'Caw-caw!',
    emoji: '🐦‍⬛',
    family: 'bird',
    badgeColor: '#475569',
    has3dRig: true,
    hasVoiceClip: false,
    durationSec: 1.15,
  },
  chick: {
    assetId: 'chick',
    labelId: 'Anak Ayam',
    labelEn: 'Little Chick',
    soundTextId: 'Cip-cip-cip!',
    soundTextEn: 'Peep-peep!',
    emoji: '🐥',
    family: 'bird',
    badgeColor: '#fde047',
    has3dRig: true,
    hasVoiceClip: false,
    durationSec: 1.1,
  },

  // === Farm & Pet Animals — 6 animals (4 with existing 3D rigs) ===
  cow: {
    assetId: 'cow',
    labelId: 'Sapi',
    labelEn: 'Cow',
    soundTextId: 'Mooo!',
    soundTextEn: 'Moo!',
    emoji: '🐄',
    family: 'animal',
    badgeColor: '#0284c7',
    has3dRig: true,
    hasVoiceClip: true,
    durationSec: 1.35,
  },
  dog: {
    assetId: 'dog',
    labelId: 'Anjing',
    labelEn: 'Dog',
    soundTextId: 'Guk-guk!',
    soundTextEn: 'Woof-woof!',
    emoji: '🐕',
    family: 'animal',
    badgeColor: '#f59e0b',
    has3dRig: true,
    hasVoiceClip: true,
    durationSec: 1.0,
  },
  horse: {
    assetId: 'horse',
    labelId: 'Kuda',
    labelEn: 'Horse',
    soundTextId: 'Hii-haa!',
    soundTextEn: 'Neigh!',
    emoji: '🐴',
    family: 'animal',
    badgeColor: '#92400e',
    has3dRig: true,
    hasVoiceClip: true,
    durationSec: 1.35,
  },
  sheep: {
    assetId: 'sheep',
    labelId: 'Domba',
    labelEn: 'Sheep',
    soundTextId: 'Mbeek!',
    soundTextEn: 'Baa!',
    emoji: '🐑',
    family: 'animal',
    badgeColor: '#cbd5e1',
    has3dRig: true,
    hasVoiceClip: true,
    durationSec: 1.15,
  },
  cat: {
    assetId: 'cat',
    labelId: 'Kucing',
    labelEn: 'Cat',
    soundTextId: 'Meong!',
    soundTextEn: 'Meow!',
    emoji: '🐱',
    family: 'animal',
    badgeColor: '#fb923c',
    has3dRig: true,
    hasVoiceClip: false,
    durationSec: 1.25,
  },
  frog: {
    assetId: 'frog',
    labelId: 'Katak',
    labelEn: 'Frog',
    soundTextId: 'Krok-krok!',
    soundTextEn: 'Ribbit!',
    emoji: '🐸',
    family: 'animal',
    badgeColor: '#22c55e',
    has3dRig: true,
    hasVoiceClip: false,
    durationSec: 1.2,
  },

  // === Wild Animals (Hewan Liar) — 4 iconic wild calls ===
  lion: {
    assetId: 'lion',
    labelId: 'Singa',
    labelEn: 'Lion',
    soundTextId: 'Auuumm!',
    soundTextEn: 'Roar!',
    emoji: '🦁',
    family: 'wild_animal',
    badgeColor: '#d97706',
    has3dRig: true,
    hasVoiceClip: false,
    durationSec: 1.5,
  },
  elephant: {
    assetId: 'elephant',
    labelId: 'Gajah',
    labelEn: 'Elephant',
    soundTextId: 'Preeeet!',
    soundTextEn: 'Trumpet!',
    emoji: '🐘',
    family: 'wild_animal',
    badgeColor: '#64748b',
    has3dRig: true,
    hasVoiceClip: false,
    durationSec: 1.4,
  },
  wolf: {
    assetId: 'wolf',
    labelId: 'Serigala',
    labelEn: 'Wolf',
    soundTextId: 'Auuuu!',
    soundTextEn: 'Awoo!',
    emoji: '🐺',
    family: 'wild_animal',
    badgeColor: '#94a3b8',
    has3dRig: true,
    hasVoiceClip: false,
    durationSec: 1.55,
  },
  monkey: {
    assetId: 'monkey',
    labelId: 'Monyet',
    labelEn: 'Monkey',
    soundTextId: 'U-u-a-a!',
    soundTextEn: 'Ooh-ooh-ah-ah!',
    emoji: '🐒',
    family: 'wild_animal',
    badgeColor: '#b45309',
    has3dRig: true,
    hasVoiceClip: false,
    durationSec: 1.3,
  },
} as Record<CreatureSoundKind, CreatureSoundProfile>;

export const CREATURE_SOUND_LIST: CreatureSoundProfile[] = [
  CREATURE_SOUND_PROFILES.songbird,
  CREATURE_SOUND_PROFILES.rooster,
  CREATURE_SOUND_PROFILES.duck,
  CREATURE_SOUND_PROFILES.owl,
  CREATURE_SOUND_PROFILES.crow,
  CREATURE_SOUND_PROFILES.chick,
  CREATURE_SOUND_PROFILES.cow,
  CREATURE_SOUND_PROFILES.dog,
  CREATURE_SOUND_PROFILES.horse,
  CREATURE_SOUND_PROFILES.sheep,
  CREATURE_SOUND_PROFILES.cat,
  CREATURE_SOUND_PROFILES.frog,
  CREATURE_SOUND_PROFILES.lion,
  CREATURE_SOUND_PROFILES.elephant,
  CREATURE_SOUND_PROFILES.wolf,
  CREATURE_SOUND_PROFILES.monkey,
];

export function resolveCreatureSoundProfile(
  assetId: string | null | undefined,
): CreatureSoundProfile | null {
  if (!assetId) return null;
  const hit = (CREATURE_SOUND_PROFILES as Record<string, CreatureSoundProfile | undefined>)[assetId];
  return hit && hit.assetId ? hit : null;
}
