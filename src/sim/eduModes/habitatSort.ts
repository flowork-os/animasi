/**
 * Pure simulation engine for `edu_habitat_sort` ("Tebak Habitat").
 * Zero three/DOM/React imports.
 */

export type HabitatZone = 'farm' | 'forest' | 'water' | 'sky';

export interface HabitatActor {
  assetId: string;
  labelId: string;
  labelEn: string;
  habitat: HabitatZone;
}

export interface HabitatSortRound {
  index: number;
  actor: HabitatActor;
  targetHabitat: HabitatZone;
  choices: [HabitatZone, HabitatZone, HabitatZone];
}

export const HABITAT_LABELS: Readonly<Record<HabitatZone, { id: string; en: string; color: string }>> = {
  farm: { id: 'Peternakan', en: 'Farm', color: '#22c55e' },
  forest: { id: 'Hutan', en: 'Forest', color: '#15803d' },
  water: { id: 'Air / Laut', en: 'Water / Sea', color: '#0ea5e9' },
  sky: { id: 'Langit', en: 'Sky', color: '#a855f7' },
};

export const HABITAT_ACTORS: readonly HabitatActor[] = [
  { assetId: 'cow', labelId: 'Sapi', labelEn: 'Cow', habitat: 'farm' },
  { assetId: 'sheep', labelId: 'Domba', labelEn: 'Sheep', habitat: 'farm' },
  { assetId: 'horse', labelId: 'Kuda', labelEn: 'Horse', habitat: 'farm' },
  { assetId: 'dog', labelId: 'Anjing', labelEn: 'Dog', habitat: 'farm' },
  { assetId: 'farm_tractor', labelId: 'Traktor Tani', labelEn: 'Farm Tractor', habitat: 'farm' },
  { assetId: 'siluman_rubah', labelId: 'Rubah Hutan', labelEn: 'Forest Fox', habitat: 'forest' },
  { assetId: 'kapal_laut', labelId: 'Kapal Laut', labelEn: 'Boat', habitat: 'water' },
  { assetId: 'helicopter', labelId: 'Helikopter', labelEn: 'Helicopter', habitat: 'sky' },
  { assetId: 'prop_plane', labelId: 'Pesawat Baling', labelEn: 'Prop Plane', habitat: 'sky' },
  { assetId: 'light_jet', labelId: 'Jet Ringan', labelEn: 'Light Jet', habitat: 'sky' },
];

const ALL_HABITATS: readonly HabitatZone[] = ['farm', 'forest', 'water', 'sky'];

export function isCorrectHabitat(actor: HabitatActor, chosen: HabitatZone): boolean {
  return actor.habitat === chosen;
}

export function buildHabitatSortEpisode(count = 5, seed = 19): HabitatSortRound[] {
  let s = seed >>> 0 || 1;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
  const pool = [...HABITAT_ACTORS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const rounds: HabitatSortRound[] = [];
  for (let i = 0; i < Math.max(1, count); i++) {
    const actor = pool[i % pool.length];
    const others = ALL_HABITATS.filter((h) => h !== actor.habitat);
    for (let k = others.length - 1; k > 0; k--) {
      const j = Math.floor(rand() * (k + 1));
      [others[k], others[j]] = [others[j], others[k]];
    }
    const rawChoices = [actor.habitat, others[0], others[1]];
    const rot = i % 3;
    const choices: [HabitatZone, HabitatZone, HabitatZone] = [
      rawChoices[rot % 3],
      rawChoices[(rot + 1) % 3],
      rawChoices[(rot + 2) % 3],
    ];
    rounds.push({
      index: i,
      actor,
      targetHabitat: actor.habitat,
      choices,
    });
  }
  return rounds;
}
