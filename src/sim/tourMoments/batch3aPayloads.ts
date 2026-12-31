import type { TourChoiceOption, TourMomentKind, TourMomentSpec } from './defs.ts';
import type { TourVarietyBag } from './variety.ts';

export type Batch3aSceneKind = Extract<
  TourMomentKind,
  'mystery_box_smash' | 'spot_the_impostor' | 'drive_thru_order'
>;

export const BATCH3A_SCENE_IDS: ReadonlySet<string> = new Set([
  'mystery_box_smash',
  'spot_the_impostor',
  'drive_thru_order',
]);

export const MYSTERY_BOX_HOLD_SEC = 1.65;
export const MYSTERY_BOX_REVEAL_SEC = 1.9;
export const IMPOSTOR_COUNTDOWN_SEC = 3.6;
export const IMPOSTOR_REVEAL_SEC = 2.0;
export const DRIVE_THRU_ITEM_INTERVAL_SEC = 0.82;
export const DRIVE_THRU_READY_HOLD_SEC = 1.3;

const GIFT_REWARDS = [
  { id: 'star', labelId: 'Bintang Emas', labelEn: 'Golden Star', emoji: '⭐', color: '#facc15' },
  { id: 'dino', labelId: 'Dinosaurus', labelEn: 'Dinosaur', emoji: '🦕', color: '#22c55e' },
  { id: 'rocket', labelId: 'Roket Mini', labelEn: 'Mini Rocket', emoji: '🚀', color: '#38bdf8' },
  { id: 'trophy', labelId: 'Piala Juara', labelEn: 'Champion Trophy', emoji: '🏆', color: '#f59e0b' },
  { id: 'rainbow', labelId: 'Pelangi', labelEn: 'Rainbow', emoji: '🌈', color: '#ec4899' },
  { id: 'crown', labelId: 'Mahkota', labelEn: 'Crown', emoji: '👑', color: '#eab308' },
] as const;

const IMPOSTOR_THEMES = [
  { baseId: 'red_apple', baseLabelId: 'Apel', baseLabelEn: 'Apple', baseEmoji: '🍎', baseHex: '#ef4444', oddId: 'green_pear', oddLabelId: 'Pir', oddLabelEn: 'Pear', oddEmoji: '🍐', oddHex: '#22c55e' },
  { baseId: 'blue_car', baseLabelId: 'Mobil', baseLabelEn: 'Car', baseEmoji: '🚙', baseHex: '#3b82f6', oddId: 'yellow_duck', oddLabelId: 'Bebek', oddLabelEn: 'Duck', oddEmoji: '🦆', oddHex: '#facc15' },
  { baseId: 'star', baseLabelId: 'Bintang', baseLabelEn: 'Star', baseEmoji: '⭐', baseHex: '#facc15', oddId: 'heart', oddLabelId: 'Hati', oddLabelEn: 'Heart', oddEmoji: '❤️', oddHex: '#f43f5e' },
  { baseId: 'cat', baseLabelId: 'Kucing', baseLabelEn: 'Cat', baseEmoji: '🐱', baseHex: '#f97316', oddId: 'frog', oddLabelId: 'Katak', oddLabelEn: 'Frog', oddEmoji: '🐸', oddHex: '#22c55e' },
  { baseId: 'circle', baseLabelId: 'Bulat', baseLabelEn: 'Circle', baseEmoji: '🔵', baseHex: '#38bdf8', oddId: 'square', oddLabelId: 'Kotak', oddLabelEn: 'Square', oddEmoji: '🟪', oddHex: '#a855f7' },
] as const;

const DRIVE_THRU_ITEMS = [
  { labelId: 'Burger', labelEn: 'Burger', emoji: '🍔' },
  { labelId: 'Kentang', labelEn: 'Fries', emoji: '🍟' },
  { labelId: 'Es Krim', labelEn: 'Ice Cream', emoji: '🍦' },
  { labelId: 'Jus', labelEn: 'Juice', emoji: '🧃' },
  { labelId: 'Donat', labelEn: 'Donut', emoji: '🍩' },
] as const;

export function buildBatch3aSceneSpec(
  idSuffix: string,
  kind: Batch3aSceneKind,
  base: {
    segmentIndex: number; x: number; z: number; rotY: number;
    distAlongTour: number; segmentLength: number; adExclusionRadiusM?: number;
  },
  rng: () => number,
  variety?: TourVarietyBag,
): TourMomentSpec {
  const safeHalf = Math.max(4.5, Math.min(7.5, base.segmentLength * 0.18));

  if (kind === 'mystery_box_smash') {
    const reward = GIFT_REWARDS[Math.floor(rng() * GIFT_REWARDS.length)];
    const winIdx = Math.floor(rng() * 3);
    const choices: TourChoiceOption[] = [0, 1, 2].map((i) => ({
      id: `box_${i}`,
      labelId: `Kado ${i + 1}`,
      labelEn: `Box ${i + 1}`,
      colorHex: i === 0 ? '#f43f5e' : i === 1 ? '#3b82f6' : '#22c55e',
      emoji: i === winIdx ? '✨' : '🎁',
      isCorrect: i === winIdx,
    }));
    return {
      ...base, id: `tm_mbox_${idSuffix}`, kind,
      triggerRadiusM: safeHalf, approachRadiusM: Math.max(9.5, Math.min(14.5, base.segmentLength * 0.3)),
      accentColor: '#f43f5e',
      titleId: 'KOTAK MISTERI!', titleEn: 'MYSTERY BOX!',
      promptId: 'Tabrak kotak berkilau! Apa isinya?', promptEn: 'Smash the glowing box! What is inside?',
      doneId: `Kejutan! Dapat ${reward.labelId}!`, doneEn: `Surprise! You got a ${reward.labelEn}!`,
      targetEmoji: reward.emoji, targetLabelId: reward.labelId, targetLabelEn: reward.labelEn,
      colorHex: reward.color, choices,
    };
  }

  if (kind === 'spot_the_impostor') {
    const themeIdx = Math.floor(rng() * IMPOSTOR_THEMES.length);
    const theme = IMPOSTOR_THEMES[themeIdx];
    const oddSlot = Math.floor(rng() * 4);
    const choices: TourChoiceOption[] = [0, 1, 2, 3].map((i) =>
      i === oddSlot
        ? { id: `imp_${i}`, labelId: theme.oddLabelId, labelEn: theme.oddLabelEn, colorHex: theme.oddHex, emoji: theme.oddEmoji, isCorrect: true }
        : { id: `imp_${i}`, labelId: theme.baseLabelId, labelEn: theme.baseLabelEn, colorHex: theme.baseHex, emoji: theme.baseEmoji, isCorrect: false },
    );
    if (variety) variety.lastColorHex = theme.oddHex.toLowerCase();
    return {
      ...base, id: `tm_imp_${idSuffix}`, kind,
      triggerRadiusM: safeHalf, approachRadiusM: Math.max(10.5, Math.min(15.5, base.segmentLength * 0.32)),
      accentColor: '#06b6d4',
      titleId: 'CARI YANG BEDA!', titleEn: 'SPOT THE IMPOSTOR!',
      promptId: 'Yang mana yang berbeda? Tulis di komentar!', promptEn: 'Which one is different? Comment below!',
      doneId: `Benar! ${theme.oddEmoji} ${theme.oddLabelId}!`, doneEn: `Yes! ${theme.oddEmoji} ${theme.oddLabelEn}!`,
      targetEmoji: theme.oddEmoji, targetLabelId: theme.oddLabelId, targetLabelEn: theme.oddLabelEn,
      colorHex: theme.oddHex, choices,
    };
  }

  const pickItem = DRIVE_THRU_ITEMS[Math.floor(rng() * DRIVE_THRU_ITEMS.length)];
  const count = 3;
  return {
    ...base, id: `tm_dt_${idSuffix}`, kind,
    triggerRadiusM: safeHalf, approachRadiusM: Math.max(10, Math.min(14.5, base.segmentLength * 0.3)),
    accentColor: '#fb923c',
    titleId: 'LOKET DRIVE-THRU', titleEn: 'DRIVE-THRU ORDER',
    promptId: `Hitung pesanan: ${count} ${pickItem.labelId}!`, promptEn: `Count the order: ${count} ${pickItem.labelEn}!`,
    doneId: `Pesanan siap! ${pickItem.emoji} Terima kasih!`, doneEn: `Order ready! ${pickItem.emoji} Thank you!`,
    targetEmoji: pickItem.emoji, targetLabelId: pickItem.labelId, targetLabelEn: pickItem.labelEn,
    coinCount: count,
  };
}
