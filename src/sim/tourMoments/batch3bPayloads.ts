import { pickSplashColor } from './batch1Payloads.ts';
import type { TourChoiceOption, TourMomentKind, TourMomentSpec } from './defs.ts';
import type { TourVarietyBag } from './variety.ts';

export type Batch3bSceneKind = Extract<
  TourMomentKind,
  'hide_and_seek_peek' | 'size_gate' | 'ball_pit_drop'
>;

export const BATCH3B_SCENE_IDS: ReadonlySet<string> = new Set([
  'hide_and_seek_peek',
  'size_gate',
  'ball_pit_drop',
]);

export const PEEK_COUNTDOWN_SEC = 3.4;
export const PEEK_REVEAL_SEC = 1.9;
export const SIZE_GATE_PROMPT_SEC = 2.4;
export const SIZE_GATE_DONE_SEC = 1.6;
export const BALL_PIT_HOLD_SEC = 2.6;

const PEEK_CRITTERS = [
  { id: 'cat', labelId: 'Kucing', labelEn: 'Cat', emoji: '🐱', color: '#f97316' },
  { id: 'dog', labelId: 'Anjing', labelEn: 'Dog', emoji: '🐶', color: '#eab308' },
  { id: 'rabbit', labelId: 'Kelinci', labelEn: 'Rabbit', emoji: '🐰', color: '#ec4899' },
  { id: 'duck', labelId: 'Bebek', labelEn: 'Duck', emoji: '🦆', color: '#facc15' },
  { id: 'cow', labelId: 'Sapi', labelEn: 'Cow', emoji: '🐮', color: '#94a3b8' },
] as const;

export function buildBatch3bSceneSpec(
  idSuffix: string,
  kind: Batch3bSceneKind,
  base: {
    segmentIndex: number; x: number; z: number; rotY: number;
    distAlongTour: number; segmentLength: number; adExclusionRadiusM?: number;
  },
  rng: () => number,
  variety?: TourVarietyBag,
): TourMomentSpec {
  const safeHalf = Math.max(4.5, Math.min(7.5, base.segmentLength * 0.18));

  if (kind === 'hide_and_seek_peek') {
    const critter = PEEK_CRITTERS[Math.floor(rng() * PEEK_CRITTERS.length)];
    const hideSlot = Math.floor(rng() * 3); // 0=Left, 1=Center, 2=Right
    const spotsId = ['Kiri', 'Tengah', 'Kanan'];
    const spotsEn = ['Left', 'Center', 'Right'];
    const choices: TourChoiceOption[] = [0, 1, 2].map((i) => ({
      id: `peek_${i}`,
      labelId: spotsId[i],
      labelEn: spotsEn[i],
      colorHex: i === 0 ? '#22c55e' : i === 1 ? '#16a34a' : '#15803d',
      emoji: i === hideSlot ? critter.emoji : '🌳',
      isCorrect: i === hideSlot,
    }));
    return {
      ...base, id: `tm_peek_${idSuffix}`, kind,
      triggerRadiusM: safeHalf, approachRadiusM: Math.max(10.5, Math.min(15.5, base.segmentLength * 0.32)),
      accentColor: '#10b981',
      titleId: 'PETAK UMPET!', titleEn: 'HIDE & SEEK!',
      promptId: `Di mana ${critter.labelId}? Kiri, Tengah, atau Kanan?`,
      promptEn: `Where is the ${critter.labelEn}? Left, Center, or Right?`,
      doneId: `Cilukba! ${critter.emoji} Ada di ${spotsId[hideSlot]}!`,
      doneEn: `Peek-a-boo! ${critter.emoji} It is in the ${spotsEn[hideSlot]}!`,
      targetAssetId: critter.id, targetLabelId: critter.labelId, targetLabelEn: critter.labelEn,
      targetEmoji: critter.emoji, colorHex: critter.color, choices,
    };
  }

  if (kind === 'size_gate') {
    const targetIdx: 0 | 1 | 2 = rng() < 0.65 ? 2 : 1; // Big or Medium fits safely
    const choices: TourChoiceOption[] = [
      { id: 'sg_0', labelId: 'Kecil', labelEn: 'Small', colorHex: '#38bdf8', emoji: '🔹', isCorrect: false },
      { id: 'sg_1', labelId: 'Sedang', labelEn: 'Medium', colorHex: '#facc15', emoji: '🟨', isCorrect: targetIdx === 1 },
      { id: 'sg_2', labelId: 'Besar', labelEn: 'Big', colorHex: '#8b5cf6', emoji: '🟪', isCorrect: targetIdx === 2 },
    ];
    const win = choices[targetIdx];
    return {
      ...base, id: `tm_size_${idSuffix}`, kind,
      triggerRadiusM: safeHalf, approachRadiusM: Math.max(10, Math.min(15, base.segmentLength * 0.3)),
      accentColor: '#8b5cf6',
      titleId: 'GERBANG UKURAN!', titleEn: 'SIZE GATE!',
      promptId: 'Gerbang mana yang muat untuk mobil ini?', promptEn: 'Which gate fits our vehicle?',
      doneId: `Pas! Lewat Gerbang ${win.labelId}!`, doneEn: `Perfect! Through the ${win.labelEn} gate!`,
      targetLabelId: win.labelId, targetLabelEn: win.labelEn, choices,
    };
  }

  const splash = pickSplashColor(rng, variety, false).color;
  return {
    ...base, id: `tm_ball_${idSuffix}`, kind,
    triggerRadiusM: safeHalf, approachRadiusM: Math.max(9.5, Math.min(14.5, base.segmentLength * 0.3)),
    accentColor: splash.hex,
    titleId: 'HUJAN BOLA WARNA!', titleEn: 'BALL PIT DROP!',
    promptId: `Waaa! Terobos kolam bola warna ${splash.nameId}!`, promptEn: `Whoa! Splash through the ${splash.nameEn} balls!`,
    doneId: `Seru sekali! Bola ${splash.nameId} membal!`, doneEn: `So fun! Bouncing ${splash.nameEn} balls!`,
    colorHex: splash.hex, colorNameId: splash.nameId, colorNameEn: splash.nameEn,
  };
}
