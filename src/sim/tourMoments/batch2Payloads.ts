import type { TourMomentKind, TourMomentSpec } from './defs.ts';
import { pickWithoutRepeat, type TourVarietyBag } from './variety.ts';

export type Batch2SceneKind = Extract<
  TourMomentKind,
  'mud_pit' | 'animal_crossing' | 'rail_crossing' | 'jump_ramp_ring' | 'toll_gate_count'
>;

export const BATCH2_SCENE_IDS: ReadonlySet<string> = new Set([
  'mud_pit',
  'animal_crossing',
  'rail_crossing',
  'jump_ramp_ring',
  'toll_gate_count',
]);

interface CrossingAnimal {
  assetId: string;
  labelId: string;
  labelEn: string;
  emoji: string;
  accent: string;
}

// Verified catalog models with authentic public/entities/<id>/voice.mp3 audio
const CROSSING_ANIMALS: readonly CrossingAnimal[] = [
  { assetId: 'cow', labelId: 'Sapi', labelEn: 'Cow', emoji: '🐮', accent: '#eab308' },
  { assetId: 'duck', labelId: 'Bebek', labelEn: 'Duck', emoji: '🦆', accent: '#facc15' },
  { assetId: 'sheep', labelId: 'Domba', labelEn: 'Sheep', emoji: '🐑', accent: '#94a3b8' },
  { assetId: 'elephant', labelId: 'Gajah', labelEn: 'Elephant', emoji: '🐘', accent: '#64748b' },
  { assetId: 'lion', labelId: 'Singa', labelEn: 'Lion', emoji: '🦁', accent: '#f59e0b' },
];

export function buildBatch2SceneSpec(
  idSuffix: string,
  kind: Batch2SceneKind,
  base: {
    segmentIndex: number;
    x: number;
    z: number;
    rotY: number;
    distAlongTour: number;
    segmentLength: number;
    adExclusionRadiusM?: number;
  },
  rng: () => number,
  variety?: TourVarietyBag,
): TourMomentSpec {
  const safeHalf = Math.max(4.5, Math.min(7.5, base.segmentLength * 0.18));

  if (kind === 'mud_pit') {
    return {
      ...base,
      id: `tm_mud_${idSuffix}`,
      kind,
      triggerRadiusM: safeHalf,
      approachRadiusM: Math.max(safeHalf + 3, 9.5),
      accentColor: '#92400e',
      titleId: 'KUBANGAN LUMPUR',
      titleEn: 'MUD PIT',
      promptId: 'Awas lumpur licin! Pelan-pelan ya!',
      promptEn: 'Watch out for squishy mud! Slow down!',
      doneId: 'Wah, roda kotor! Saatnya cuci mobil!',
      doneEn: 'Whoa, muddy wheels! Time for a car wash!',
    };
  }

  if (kind === 'animal_crossing') {
    const pick = variety
      ? pickWithoutRepeat(
          CROSSING_ANIMALS,
          (a) => a.assetId,
          variety.usedAnimals,
          new Set(variety.lastAnimalId ? [variety.lastAnimalId] : []),
          rng,
        ).item
      : CROSSING_ANIMALS[Math.floor(rng() * CROSSING_ANIMALS.length)];
    if (variety) {
      variety.usedAnimals.add(pick.assetId);
      variety.lastAnimalId = pick.assetId;
    }
    const count = 3 + (rng() < 0.45 ? 1 : 0);
    return {
      ...base,
      id: `tm_animal_${idSuffix}`,
      kind,
      triggerRadiusM: safeHalf,
      approachRadiusM: Math.max(10, Math.min(15, base.segmentLength * 0.3)),
      accentColor: pick.accent,
      titleId: 'HEWAN MENYEBERANG',
      titleEn: 'ANIMAL CROSSING',
      promptId: `Berhenti! Ayo hitung ${pick.labelId} menyeberang!`,
      promptEn: `Stop! Count the ${pick.labelEn.toLowerCase()}s crossing!`,
      doneId: `Hebat! ${count} ${pick.labelId} sudah lewat!`,
      doneEn: `Awesome! ${count} ${pick.labelEn.toLowerCase()}s crossed!`,
      crossingAnimalId: pick.assetId,
      crossingCount: count,
      targetAssetId: pick.assetId,
      targetLabelId: pick.labelId,
      targetLabelEn: pick.labelEn,
      targetEmoji: pick.emoji,
      soundKind: 'creature',
    };
  }

  if (kind === 'rail_crossing') {
    const wagons = rng() < 0.5 ? 4 : 5;
    return {
      ...base,
      id: `tm_rail_${idSuffix}`,
      kind,
      triggerRadiusM: safeHalf,
      approachRadiusM: Math.max(10.5, Math.min(16, base.segmentLength * 0.32)),
      accentColor: '#ef4444',
      titleId: 'PERLINTASAN KERETA',
      titleEn: 'RAIL CROSSING',
      promptId: `Palang turun! Hitung ${wagons} gerbong kereta!`,
      promptEn: `Gate down! Count all ${wagons} train cars!`,
      doneId: 'Kereta lewat! Palang dibuka!',
      doneEn: 'Train passed! Gates opening!',
      wagonCount: wagons,
    };
  }

  if (kind === 'jump_ramp_ring') {
    return {
      ...base,
      id: `tm_jump_${idSuffix}`,
      kind,
      triggerRadiusM: Math.max(5.5, Math.min(8.5, base.segmentLength * 0.22)),
      approachRadiusM: Math.max(9.5, Math.min(14, base.segmentLength * 0.28)),
      accentColor: '#f59e0b',
      titleId: 'LOMPATAN BINTANG!',
      titleEn: 'STAR RING JUMP!',
      promptId: 'WUUUSH! Lompat melewati cincin bintang!',
      promptEn: 'WHOOSH! Jump through the star ring!',
      doneId: 'LOMPATAN SUPER KEREN!',
      doneEn: 'SUPER AWESOME JUMP!',
    };
  }

  const coins = 3;
  return {
    ...base,
    id: `tm_toll_${idSuffix}`,
    kind,
    triggerRadiusM: safeHalf,
    approachRadiusM: Math.max(10, Math.min(14.5, base.segmentLength * 0.3)),
    accentColor: '#10b981',
    titleId: 'GERBANG TOL',
    titleEn: 'TOLL GATE',
    promptId: `Bayar tol! Ayo hitung ${coins} koin emas!`,
    promptEn: `Toll stop! Count ${coins} golden coins!`,
    doneId: 'Lunas! Gerbang tol terbuka!',
    doneEn: 'All paid! Toll gate open!',
    coinCount: coins,
  };
}
