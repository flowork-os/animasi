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

export function clampCoord(v: number, limit: number): number {
  return Math.max(-limit, Math.min(limit, v));
}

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

  const push = (dist: number, lat: number, spec: Omit<ChallengeSpawnSpec, 'x' | 'z' | 'rotationY'>) => {
    if (out.length >= 100) return;
    out.push({
      ...spec,
      x: clampCoord(heroPos.x + fwdX * dist + rightX * lat, safeLim),
      z: clampCoord(heroPos.z + fwdZ * dist + rightZ * lat, safeLim),
      rotationY: heroYaw,
    });
  };

  for (let i = 0; i < 8; i++) {
    const dist = 10 + i * 2.4;
    push(dist, -3.2, { assetId: 'traffic_cone', name: `Cone L${i + 1}`, color: '#f97316', scale: 1.0 });
    push(dist, 3.2, { assetId: 'traffic_cone', name: `Cone R${i + 1}`, color: '#f97316', scale: 1.0 });
  }
  push(24, 0, { assetId: 'ring_gate', name: 'Gerbang Pelangi 1', color: '#38bdf8', scale: 1.25 });

  for (let i = 0; i < 16; i++) {
    const dist = 30 + i * 2.1;
    push(dist, -1.65, { assetId: 'domino_block', name: `Domino L${i + 1}`, color: OBSTACLE_COLORS[i % OBSTACLE_COLORS.length], scale: 1.0 });
    push(dist, 1.65, { assetId: 'domino_block', name: `Domino R${i + 1}`, color: OBSTACLE_COLORS[(i + 2) % OBSTACLE_COLORS.length], scale: 1.0 });
  }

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

  for (let i = 0; i < 14; i++) {
    push(80 + i * 2.2, Math.sin(i * 1.4) * 3.1, {
      assetId: 'physics_ball',
      name: `Bola Raksasa ${i + 1}`,
      color: OBSTACLE_COLORS[(i + 1) % OBSTACLE_COLORS.length],
      scale: 1.15,
    });
  }

  push(96, 0, { assetId: 'ring_gate', name: 'Gerbang Finis', color: '#facc15', scale: 1.4 });
  for (let i = 0; i < 10; i++) {
    push(102 + Math.floor(i / 2) * 3.2, i % 2 === 0 ? -2.2 : 2.2, {
      assetId: 'barrier',
      name: `Palang ${i + 1}`,
      color: '#ef4444',
      scale: 1.0,
    });
  }
  while (out.length < 100) {
    const idx = out.length;
    push(114 + (idx % 4) * 2.1, ((idx % 5) - 2) * 1.8, {
      assetId: 'crate',
      name: `Tong Finis ${idx + 1}`,
      color: '#dc2626',
      scale: 1.05,
      isExplosiveBarrel: true,
    });
  }
  return out;
}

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
