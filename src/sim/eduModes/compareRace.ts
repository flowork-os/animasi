/**
 * Pure simulation engine for `edu_compare_race` ("Besar vs Kecil / Cepat vs Lambat").
 * Zero three/DOM/React imports.
 */

export type CompareDimension = 'size' | 'speed';

export interface CompareContender {
  id: string;
  labelId: string;
  labelEn: string;
  sizeRank: number;
  speedMps: number;
  color: string;
}

export interface CompareRound {
  index: number;
  dimension: CompareDimension;
  askHigher: boolean;
  left: CompareContender;
  right: CompareContender;
  winnerSide: 'left' | 'right';
}

export const COMPARE_CONTENDERS: readonly CompareContender[] = [
  { id: 'dump_truck', labelId: 'Truk Tanah', labelEn: 'Dump Truck', sizeRank: 9, speedMps: 18, color: '#f59e0b' },
  { id: 'city_bus', labelId: 'Bus Kota', labelEn: 'City Bus', sizeRank: 10, speedMps: 20, color: '#3b82f6' },
  { id: 'supercar_svj', labelId: 'Supercar', labelEn: 'Supercar', sizeRank: 4, speedMps: 44, color: '#ef4444' },
  { id: 'sport_car', labelId: 'Mobil Sport', labelEn: 'Sport Car', sizeRank: 4, speedMps: 38, color: '#22c55e' },
  { id: 'farm_tractor', labelId: 'Traktor Tani', labelEn: 'Farm Tractor', sizeRank: 6, speedMps: 12, color: '#16a34a' },
  { id: 'light_jet', labelId: 'Jet Ringan', labelEn: 'Light Jet', sizeRank: 8, speedMps: 56, color: '#06b6d4' },
  { id: 'pickup_raptor', labelId: 'Pickup Raptor', labelEn: 'Pickup Raptor', sizeRank: 7, speedMps: 32, color: '#dc2626' },
  { id: 'citizen', labelId: 'Warga Mini', labelEn: 'Mini Citizen', sizeRank: 1, speedMps: 8, color: '#a855f7' },
];

export function getComparePrompt(round: CompareRound, lang: 'id' | 'en' = 'id'): string {
  if (lang === 'en') {
    if (round.dimension === 'size') return round.askHigher ? 'Which is BIGGER?' : 'Which is SMALLER?';
    return round.askHigher ? 'Which is FASTER?' : 'Which is SLOWER?';
  }
  if (round.dimension === 'size') return round.askHigher ? 'Mana yang LEBIH BESAR?' : 'Mana yang LEBIH KECIL?';
  return round.askHigher ? 'Mana yang LEBIH CEPAT?' : 'Mana yang LEBIH LAMBAT?';
}

export function pickCompareWinner(
  left: CompareContender,
  right: CompareContender,
  dimension: CompareDimension,
  askHigher: boolean,
): 'left' | 'right' {
  const lv = dimension === 'size' ? left.sizeRank : left.speedMps;
  const rv = dimension === 'size' ? right.sizeRank : right.speedMps;
  if (askHigher) return lv >= rv ? 'left' : 'right';
  return lv <= rv ? 'left' : 'right';
}

export function buildCompareEpisode(
  count = 4,
  seed = 7,
  pool: readonly CompareContender[] = COMPARE_CONTENDERS,
): CompareRound[] {
  const safePool = pool.length >= 2 ? pool : COMPARE_CONTENDERS;
  let s = seed >>> 0 || 1;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
  const rounds: CompareRound[] = [];

  for (let i = 0; i < Math.max(1, count); i++) {
    const dimension: CompareDimension = i % 2 === 0 ? 'size' : 'speed';
    const askHigher = Math.floor(i / 2) % 2 === 0;
    const idxA = Math.floor(rand() * safePool.length);
    let idxB = Math.floor(rand() * safePool.length);
    let guard = 0;
    while (guard < 16) {
      const a = safePool[idxA];
      const b = safePool[idxB];
      const metricDiff =
        dimension === 'size' ? a.sizeRank !== b.sizeRank : a.speedMps !== b.speedMps;
      if (idxA !== idxB && metricDiff) break;
      idxB = (idxB + 1) % safePool.length;
      guard++;
    }
    const left = safePool[idxA];
    const right = safePool[idxB];
    rounds.push({
      index: i,
      dimension,
      askHigher,
      left,
      right,
      winnerSide: pickCompareWinner(left, right, dimension, askHigher),
    });
  }
  return rounds;
}
