export interface ChallengeSpawnSpec {
  assetId: string;
  name: string;
  x: number;
  z: number;
  rotationY: number;
  color: string;
  scale: number;
  isExplosiveBarrel?: boolean;
}

const OBSTACLE_COLORS = ['#ef4444', '#f59e0b', '#22c55e', '#38bdf8', '#a855f7', '#ec4899'];

function clampCoord(v: number, limit: number): number {
  return Math.max(-limit, Math.min(limit, v));
}

/**
 * Generates a dramatic straight gauntlet of exactly 100 destructible/physics obstacles
 * (domino rows, crate pyramids, explosive barrels, traffic cones, giant balls, barriers, and ring gates)
 * aligned directly in front of the hero's heading inside the map bounds.
 */
export function buildObstacleChallengeLayout(
  heroPos: { x: number; z: number },
  heroYaw: number,
  arenaLimit = 104,
): ChallengeSpawnSpec[] {
  const fwdX = -Math.sin(heroYaw);
  const fwdZ = -Math.cos(heroYaw);
  const rightX = Math.cos(heroYaw);
  const rightZ = -Math.sin(heroYaw);
  const safeLim = Math.max(40, arenaLimit - 6);
  const out: ChallengeSpawnSpec[] = [];

  const push = (
    dist: number,
    lat: number,
    spec: Omit<ChallengeSpawnSpec, 'x' | 'z' | 'rotationY'>,
  ) => {
    if (out.length >= 100) return;
    out.push({
      ...spec,
      x: clampCoord(heroPos.x + fwdX * dist + rightX * lat, safeLim),
      z: clampCoord(heroPos.z + fwdZ * dist + rightZ * lat, safeLim),
      rotationY: heroYaw,
    });
  };

  // 1. Opening cone funnel (16 cones)
  for (let i = 0; i < 8; i++) {
    const dist = 10 + i * 2.4;
    push(dist, -3.2, { assetId: 'traffic_cone', name: `Cone L${i + 1}`, color: '#f97316', scale: 1.0 });
    push(dist, 3.2, { assetId: 'traffic_cone', name: `Cone R${i + 1}`, color: '#f97316', scale: 1.0 });
  }

  // 2. First rainbow ring gate
  push(24, 0, { assetId: 'ring_gate', name: 'Gerbang Pelangi 1', color: '#38bdf8', scale: 1.25 });

  // 3. Domino chain corridor (32 domino blocks in 2 crisp rows)
  for (let i = 0; i < 16; i++) {
    const dist = 30 + i * 2.1;
    const c = OBSTACLE_COLORS[i % OBSTACLE_COLORS.length];
    push(dist, -1.65, { assetId: 'domino_block', name: `Domino L${i + 1}`, color: c, scale: 1.0 });
    push(dist, 1.65, { assetId: 'domino_block', name: `Domino R${i + 1}`, color: OBSTACLE_COLORS[(i + 2) % OBSTACLE_COLORS.length], scale: 1.0 });
  }

  // 4. Crate smash walls (18 crates across 3 rows)
  for (let r = 0; r < 3; r++) {
    const dist = 66 + r * 3.8;
    for (let c = -2; c <= 3; c++) {
      push(dist, (c - 0.5) * 1.45, {
        assetId: 'crate',
        name: `Peti ${r + 1}-${c + 3}`,
        color: r === 1 ? '#dc2626' : '#f59e0b',
        scale: 1.0,
        isExplosiveBarrel: r === 1 && (c === 0 || c === 1),
      });
    }
  }

  // 5. Giant bouncing physics balls (14 balls)
  for (let i = 0; i < 14; i++) {
    const dist = 80 + i * 2.2;
    const lat = Math.sin(i * 1.4) * 3.1;
    push(dist, lat, {
      assetId: 'physics_ball',
      name: `Bola Raksasa ${i + 1}`,
      color: OBSTACLE_COLORS[(i + 1) % OBSTACLE_COLORS.length],
      scale: 1.15,
    });
  }

  // 6. Tactical barriers + explosive finale barrels (19 remaining items)
  push(96, 0, { assetId: 'ring_gate', name: 'Gerbang Finis', color: '#facc15', scale: 1.4 });
  for (let i = 0; i < 10; i++) {
    const dist = 102 + Math.floor(i / 2) * 3.2;
    const lat = i % 2 === 0 ? -2.2 : 2.2;
    push(dist, lat, {
      assetId: 'barrier',
      name: `Palang ${i + 1}`,
      color: '#ef4444',
      scale: 1.0,
    });
  }
  while (out.length < 100) {
    const idx = out.length;
    const dist = 114 + (idx % 4) * 2.1;
    const lat = ((idx % 5) - 2) * 1.8;
    push(dist, lat, {
      assetId: 'crate',
      name: `Tong Finis ${idx + 1}`,
      color: '#dc2626',
      scale: 1.05,
      isExplosiveBarrel: true,
    });
  }

  return out;
}

/**
 * Generates fanned chase patrol spawn positions behind the hero for Mode Police Chase.
 */
export function buildPoliceChasePositions(
  heroPos: { x: number; z: number },
  heroYaw: number,
  arenaLimit = 104,
  count = 4,
): ChallengeSpawnSpec[] {
  const safeCount = Math.max(2, Math.min(6, Math.floor(count)));
  const fwdX = -Math.sin(heroYaw);
  const fwdZ = -Math.cos(heroYaw);
  const rightX = Math.cos(heroYaw);
  const rightZ = -Math.sin(heroYaw);
  const safeLim = Math.max(36, arenaLimit - 8);
  const out: ChallengeSpawnSpec[] = [];

  for (let i = 0; i < safeCount; i++) {
    const spread = (i - (safeCount - 1) * 0.5) * 6.5;
    const backDist = 14 + (i % 2) * 6.5;
    out.push({
      assetId: 'police_car',
      name: `Polisi Kejar ${i + 1}`,
      x: clampCoord(heroPos.x - fwdX * backDist + rightX * spread, safeLim),
      z: clampCoord(heroPos.z - fwdZ * backDist + rightZ * spread, safeLim),
      rotationY: heroYaw,
      color: i % 2 === 0 ? '#1e3a8a' : '#0f172a',
      scale: 1.0,
    });
  }

  return out;
}

const ELIMINATION_RACER_SPECS = [
  { assetId: 'sport_car', name: 'Pembalap Merah', color: '#ef4444' },
  { assetId: 'suv_offroad', name: 'Pembalap Biru', color: '#0ea5e9' },
  { assetId: 'police_car', name: 'Pembalap Polisi', color: '#1e3a8a' },
  { assetId: 'monster_truck', name: 'Pembalap Monster', color: '#dc2626' },
  { assetId: 'tank_mini', name: 'Pembalap Tank', color: '#4d7c0f' },
  { assetId: 'dump_truck', name: 'Pembalap Kuning', color: '#eab308' },
] as const;

/**
 * Builds a 6-racer staggered starting grid plus finish-line rainbow gates & side cones
 * aligned ahead of the starting anchor.
 */
export function buildEliminationRaceLayout(
  originPos: { x: number; z: number },
  headingYaw: number,
  arenaLimit = 104,
): { racers: ChallengeSpawnSpec[]; props: ChallengeSpawnSpec[] } {
  const fwdX = -Math.sin(headingYaw);
  const fwdZ = -Math.cos(headingYaw);
  const rightX = Math.cos(headingYaw);
  const rightZ = -Math.sin(headingYaw);
  const safeLim = Math.max(40, arenaLimit - 8);

  const racers: ChallengeSpawnSpec[] = ELIMINATION_RACER_SPECS.map((spec, idx) => {
    const row = Math.floor(idx / 3);
    const col = (idx % 3) - 1;
    const lat = col * 5.2;
    const dist = -row * 6.5;
    return {
      assetId: spec.assetId,
      name: spec.name,
      x: clampCoord(originPos.x + fwdX * dist + rightX * lat, safeLim),
      z: clampCoord(originPos.z + fwdZ * dist + rightZ * lat, safeLim),
      rotationY: headingYaw,
      color: spec.color,
      scale: 1.0,
    };
  });

  const props: ChallengeSpawnSpec[] = [];
  for (let i = 1; i <= 5; i++) {
    const dist = i * 16;
    props.push({
      assetId: 'traffic_cone',
      name: `Track Cone L${i}`,
      x: clampCoord(originPos.x + fwdX * dist - rightX * 9.5, safeLim),
      z: clampCoord(originPos.z + fwdZ * dist - rightZ * 9.5, safeLim),
      rotationY: headingYaw,
      color: '#f97316',
      scale: 1.0,
    });
    props.push({
      assetId: 'traffic_cone',
      name: `Track Cone R${i}`,
      x: clampCoord(originPos.x + fwdX * dist + rightX * 9.5, safeLim),
      z: clampCoord(originPos.z + fwdZ * dist + rightZ * 9.5, safeLim),
      rotationY: headingYaw,
      color: '#f97316',
      scale: 1.0,
    });
  }
  props.push({
    assetId: 'ring_gate',
    name: 'Gerbang Start',
    x: clampCoord(originPos.x + fwdX * 6, safeLim),
    z: clampCoord(originPos.z + fwdZ * 6, safeLim),
    rotationY: headingYaw,
    color: '#22c55e',
    scale: 1.45,
  });
  props.push({
    assetId: 'ring_gate',
    name: 'Gerbang Finis Balap',
    x: clampCoord(originPos.x + fwdX * 88, safeLim),
    z: clampCoord(originPos.z + fwdZ * 88, safeLim),
    rotationY: headingYaw,
    color: '#facc15',
    scale: 1.65,
  });

  return { racers, props };
}

/**
 * Picks the trailing racer ID furthest behind along the race forward heading.
 */
export function pickEliminationLastPlace(
  racers: readonly { id: string; x: number; z: number }[],
  headingYaw: number,
): { id: string; progress: number } | null {
  if (racers.length <= 1) return null;
  const fwdX = -Math.sin(headingYaw);
  const fwdZ = -Math.cos(headingYaw);
  let last = { id: racers[0].id, progress: racers[0].x * fwdX + racers[0].z * fwdZ };
  for (let i = 1; i < racers.length; i++) {
    const p = racers[i].x * fwdX + racers[i].z * fwdZ;
    if (p < last.progress) {
      last = { id: racers[i].id, progress: p };
    }
  }
  return last;
}

/**
 * Builds a dramatic Convoy Escape scenario: armored hero convoy + 2 escort vehicles
 * chased from behind by a Boss Monster + Gank Motor pursuers, with flare cones ahead.
 */
export function buildConvoyEscapeLayout(
  heroPos: { x: number; z: number },
  heroYaw: number,
  arenaLimit = 104,
): {
  escorts: ChallengeSpawnSpec[];
  pursuers: ChallengeSpawnSpec[];
  props: ChallengeSpawnSpec[];
} {
  const fwdX = -Math.sin(heroYaw);
  const fwdZ = -Math.cos(heroYaw);
  const rightX = Math.cos(heroYaw);
  const rightZ = -Math.sin(heroYaw);
  const safeLim = Math.max(40, arenaLimit - 8);
  const pos = (dist: number, lat: number) => ({
    x: clampCoord(heroPos.x + fwdX * dist + rightX * lat, safeLim),
    z: clampCoord(heroPos.z + fwdZ * dist + rightZ * lat, safeLim),
  });

  const escorts: ChallengeSpawnSpec[] = [
    {
      assetId: 'police_car',
      name: 'Kawal Konvoi 1',
      ...pos(8, -5.4),
      rotationY: heroYaw,
      color: '#1e3a8a',
      scale: 1.0,
    },
    {
      assetId: 'tank_mini',
      name: 'Kawal Konvoi 2',
      ...pos(8, 5.4),
      rotationY: heroYaw,
      color: '#3f6212',
      scale: 1.0,
    },
  ];

  const pursuers: ChallengeSpawnSpec[] = [
    {
      assetId: 'monster_titan',
      name: 'Boss Pengejar Konvoi',
      ...pos(-19, 0),
      rotationY: heroYaw,
      color: '#b91c1c',
      scale: 1.15,
    },
    {
      assetId: 'gank_motor',
      name: 'Gank Pengejar Kiri',
      ...pos(-14, -7.2),
      rotationY: heroYaw,
      color: '#18181b',
      scale: 1.05,
    },
    {
      assetId: 'gank_motor',
      name: 'Gank Pengejar Kanan',
      ...pos(-14, 7.2),
      rotationY: heroYaw,
      color: '#18181b',
      scale: 1.05,
    },
  ];

  const props: ChallengeSpawnSpec[] = [];
  for (let i = 1; i <= 4; i++) {
    props.push({
      assetId: 'traffic_cone',
      name: `Flare Konvoi L${i}`,
      ...pos(i * 15, -8.5),
      rotationY: heroYaw,
      color: '#f97316',
      scale: 1.0,
    });
    props.push({
      assetId: 'traffic_cone',
      name: `Flare Konvoi R${i}`,
      ...pos(i * 15, 8.5),
      rotationY: heroYaw,
      color: '#f97316',
      scale: 1.0,
    });
  }
  props.push({
    assetId: 'ring_gate',
    name: 'Gerbang Aman Konvoi',
    ...pos(68, 0),
    rotationY: heroYaw,
    color: '#22c55e',
    scale: 1.55,
  });

  return { escorts, pursuers, props };
}

/**
 * Builds a dramatic 1v1 Melee Duel arena facing Ninja Katana vs Roblox Juara.
 */
export function buildMeleeDuelLayout(
  anchorPos: { x: number; z: number },
  headingYaw: number,
  arenaLimit = 104,
): {
  ninja: ChallengeSpawnSpec;
  roblox: ChallengeSpawnSpec;
  props: ChallengeSpawnSpec[];
} {
  const rightX = Math.cos(headingYaw);
  const rightZ = -Math.sin(headingYaw);
  const safeLim = Math.max(40, arenaLimit - 8);
  const pt = (lat: number, offset = 0) => {
    const fwdX = -Math.sin(headingYaw);
    const fwdZ = -Math.cos(headingYaw);
    return {
      x: clampCoord(anchorPos.x + rightX * lat + fwdX * offset, safeLim),
      z: clampCoord(anchorPos.z + rightZ * lat + fwdZ * offset, safeLim),
    };
  };

  const ninja: ChallengeSpawnSpec = {
    assetId: 'ninja_unit',
    name: 'Ninja Katana',
    ...pt(-7.5, 0),
    rotationY: headingYaw - Math.PI / 2,
    color: '#0f172a',
    scale: 1.25,
  };
  const roblox: ChallengeSpawnSpec = {
    assetId: 'roblox_avatar',
    name: 'Roblox Juara',
    ...pt(7.5, 0),
    rotationY: headingYaw + Math.PI / 2,
    color: '#2563eb',
    scale: 1.25,
  };

  const props: ChallengeSpawnSpec[] = [
    {
      assetId: 'ring_gate',
      name: 'Gerbang Duel',
      ...pt(0, -10),
      rotationY: headingYaw,
      color: '#38bdf8',
      scale: 1.45,
    },
    {
      assetId: 'traffic_cone',
      name: 'Duel Corner 1',
      ...pt(-12, -8),
      rotationY: headingYaw,
      color: '#ef4444',
      scale: 1.0,
    },
    {
      assetId: 'traffic_cone',
      name: 'Duel Corner 2',
      ...pt(12, -8),
      rotationY: headingYaw,
      color: '#38bdf8',
      scale: 1.0,
    },
    {
      assetId: 'traffic_cone',
      name: 'Duel Corner 3',
      ...pt(-12, 8),
      rotationY: headingYaw,
      color: '#ef4444',
      scale: 1.0,
    },
    {
      assetId: 'traffic_cone',
      name: 'Duel Corner 4',
      ...pt(12, 8),
      rotationY: headingYaw,
      color: '#38bdf8',
      scale: 1.0,
    },
  ];

  return { ninja, roblox, props };
}
