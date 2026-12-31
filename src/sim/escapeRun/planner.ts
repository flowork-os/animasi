import type {
  EscapeChaserKind,
  EscapeHazardKind,
  EscapeHazardSpec,
  EscapeRacerPlan,
  EscapeRunPlan,
} from './types.ts';

const VEHICLE_POOL: ReadonlyArray<{ assetId: string; label: string; colorHex: string; baseSpeed: number }> = [
  { assetId: 'supercar_svj', label: 'Aventador SVJ', colorHex: '#facc15', baseSpeed: 31.5 },
  { assetId: 'sport_car', label: 'Mobil Sport', colorHex: '#ef4444', baseSpeed: 30.8 },
  { assetId: 'pickup_raptor', label: 'Raptor 4x4', colorHex: '#38bdf8', baseSpeed: 29.8 },
  { assetId: 'monster_truck', label: 'Monster Truck', colorHex: '#f97316', baseSpeed: 29.2 },
  { assetId: 'suv_g63', label: 'SUV G63', colorHex: '#22c55e', baseSpeed: 29.5 },
  { assetId: 'police_car', label: 'Mobil Polisi', colorHex: '#60a5fa', baseSpeed: 30.4 },
  { assetId: 'tank_mini', label: 'Tank Mini', colorHex: '#4ade80', baseSpeed: 28.5 },
  { assetId: 'dump_truck', label: 'Truk Dump', colorHex: '#eab308', baseSpeed: 28.2 },
];

const LANE_OFFSETS = [-4.6, 0, 4.6] as const;

function createRng(seed: number): () => number {
  let s = (seed >>> 0) || 123456789;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

export interface BuildEscapeRunPlanOptions {
  seed: number;
  mapId: string;
  heroAssetId?: string;
  chaserKind?: EscapeChaserKind | 'random';
  lang?: 'id' | 'en';
  durationSec?: number;
}

export function buildEscapeRunPlan(opts: BuildEscapeRunPlanOptions): EscapeRunPlan {
  const rng = createRng(opts.seed);
  const lang: 'id' | 'en' = opts.lang === 'en' ? 'en' : 'id';
  const durationSec = Math.max(24, Math.min(90, opts.durationSec ?? 45));
  const finishZ = Math.round(Math.max(420, Math.min(720, durationSec * 12.2)));

  const chaserKind: EscapeChaserKind =
    opts.chaserKind === 'boulder' || opts.chaserKind === 'physics_ball'
      ? opts.chaserKind
      : rng() < 0.5
        ? 'physics_ball'
        : 'boulder';

  const heroEntry =
    opts.heroAssetId && opts.heroAssetId !== 'random'
      ? VEHICLE_POOL.find((v) => v.assetId === opts.heroAssetId) ?? {
          assetId: opts.heroAssetId,
          label: opts.heroAssetId.replace(/_/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()),
          colorHex: '#facc15',
          baseSpeed: 30.8,
        }
      : VEHICLE_POOL[Math.floor(rng() * VEHICLE_POOL.length)];

  const rivals = VEHICLE_POOL.filter((v) => v.assetId !== heroEntry.assetId);
  const pickedRivals: typeof rivals = [];
  while (pickedRivals.length < 2 && rivals.length > 0) {
    const idx = Math.floor(rng() * rivals.length);
    pickedRivals.push(rivals.splice(idx, 1)[0]);
  }

  const racers: EscapeRacerPlan[] = [heroEntry, ...pickedRivals].map((entry, idx) => ({
    slotIndex: idx,
    assetId: entry.assetId,
    label: entry.label,
    colorHex: entry.colorHex,
    laneOffset: LANE_OFFSETS[idx] ?? 0,
    isHero: idx === 0,
    baseSpeed: entry.baseSpeed + (rng() - 0.5) * 1.4,
  }));

  const hazards: EscapeHazardSpec[] = [];
  let seq = 0;
  const pattern: readonly EscapeHazardKind[] = [
    'ramp',
    'barrel_pack',
    'ring_gate',
    'trampoline',
    'wobble_bridge',
  ];

  for (let z = 44; z < finishZ - 42; z += 36 + Math.floor(rng() * 14)) {
    const kind = pattern[seq % pattern.length];
    const laneIdx = Math.floor(rng() * 3);
    const laneOffset = LANE_OFFSETS[laneIdx];

    if (kind === 'wobble_bridge') {
      hazards.push({
        id: `eh_${seq++}`,
        kind,
        laneOffset: 0,
        z,
        length: 18,
        width: 15.2,
        height: 0.45,
      });
    } else if (kind === 'ring_gate') {
      hazards.push({
        id: `eh_${seq++}`,
        kind,
        laneOffset,
        z,
        length: 3.2,
        width: 4.8,
        height: 5.2,
      });
    } else if (kind === 'ramp') {
      hazards.push({
        id: `eh_${seq++}`,
        kind,
        laneOffset: LANE_OFFSETS[(laneIdx + 1) % 3],
        z,
        length: 9.5,
        width: 4.2,
        height: 2.6,
      });
    } else if (kind === 'trampoline') {
      hazards.push({
        id: `eh_${seq++}`,
        kind,
        laneOffset,
        z,
        length: 5.2,
        width: 4.2,
        height: 0.7,
      });
    } else {
      // barrel_pack in 1 lane only so drivers can dodge or smash
      hazards.push({
        id: `eh_${seq++}`,
        kind: 'barrel_pack',
        laneOffset,
        z,
        length: 2.8,
        width: 3.4,
        height: 1.4,
      });
    }
  }

  return {
    seed: opts.seed,
    mapId: opts.mapId,
    lang,
    chaserKind,
    chaserRadius: 5.8,
    roadHalfWidth: 9.6,
    laneHalfWidth: 7.8,
    finishZ,
    durationSec,
    racers,
    hazards,
  };
}
