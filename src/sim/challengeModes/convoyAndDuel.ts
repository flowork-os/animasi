import { clampCoord, type ChallengeSpawnSpec } from './obstacleAndChase.ts';

export function buildConvoyEscapeLayout(
  heroPos: { x: number; z: number },
  heroYaw: number,
  arenaLimit = 104,
): { escorts: ChallengeSpawnSpec[]; pursuers: ChallengeSpawnSpec[]; props: ChallengeSpawnSpec[] } {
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
    { assetId: 'police_car', name: 'Kawal Konvoi 1', ...pos(8, -5.4), rotationY: heroYaw, color: '#1e3a8a', scale: 1.0 },
    { assetId: 'tank_mini', name: 'Kawal Konvoi 2', ...pos(8, 5.4), rotationY: heroYaw, color: '#3f6212', scale: 1.0 },
  ];
  const pursuers: ChallengeSpawnSpec[] = [
    { assetId: 'monster_titan', name: 'Boss Pengejar Konvoi', ...pos(-19, 0), rotationY: heroYaw, color: '#b91c1c', scale: 1.15 },
    { assetId: 'gank_motor', name: 'Gank Pengejar Kiri', ...pos(-14, -7.2), rotationY: heroYaw, color: '#18181b', scale: 1.05 },
    { assetId: 'gank_motor', name: 'Gank Pengejar Kanan', ...pos(-14, 7.2), rotationY: heroYaw, color: '#18181b', scale: 1.05 },
  ];
  const props: ChallengeSpawnSpec[] = [];
  for (let i = 1; i <= 4; i++) {
    props.push(
      { assetId: 'traffic_cone', name: `Flare Konvoi L${i}`, ...pos(i * 15, -8.5), rotationY: heroYaw, color: '#f97316', scale: 1.0 },
      { assetId: 'traffic_cone', name: `Flare Konvoi R${i}`, ...pos(i * 15, 8.5), rotationY: heroYaw, color: '#f97316', scale: 1.0 },
    );
  }
  props.push({ assetId: 'ring_gate', name: 'Gerbang Aman Konvoi', ...pos(68, 0), rotationY: heroYaw, color: '#22c55e', scale: 1.55 });
  return { escorts, pursuers, props };
}

export function buildMeleeDuelLayout(
  anchorPos: { x: number; z: number },
  headingYaw: number,
  arenaLimit = 104,
): { ninja: ChallengeSpawnSpec; roblox: ChallengeSpawnSpec; props: ChallengeSpawnSpec[] } {
  const rightX = Math.cos(headingYaw);
  const rightZ = -Math.sin(headingYaw);
  const safeLim = Math.max(40, arenaLimit - 8);
  const pt = (lat: number, offset = 0) => ({
    x: clampCoord(anchorPos.x + rightX * lat - Math.sin(headingYaw) * offset, safeLim),
    z: clampCoord(anchorPos.z + rightZ * lat - Math.cos(headingYaw) * offset, safeLim),
  });

  const ninja: ChallengeSpawnSpec = { assetId: 'ninja_unit', name: 'Ninja Katana', ...pt(-7.5, 0), rotationY: headingYaw - Math.PI / 2, color: '#0f172a', scale: 1.25 };
  const roblox: ChallengeSpawnSpec = { assetId: 'roblox_avatar', name: 'Roblox Juara', ...pt(7.5, 0), rotationY: headingYaw + Math.PI / 2, color: '#2563eb', scale: 1.25 };
  const props: ChallengeSpawnSpec[] = [
    { assetId: 'ring_gate', name: 'Gerbang Duel', ...pt(0, -10), rotationY: headingYaw, color: '#38bdf8', scale: 1.45 },
    { assetId: 'traffic_cone', name: 'Duel Corner 1', ...pt(-12, -8), rotationY: headingYaw, color: '#ef4444', scale: 1.0 },
    { assetId: 'traffic_cone', name: 'Duel Corner 2', ...pt(12, -8), rotationY: headingYaw, color: '#38bdf8', scale: 1.0 },
    { assetId: 'traffic_cone', name: 'Duel Corner 3', ...pt(-12, 8), rotationY: headingYaw, color: '#ef4444', scale: 1.0 },
    { assetId: 'traffic_cone', name: 'Duel Corner 4', ...pt(12, 8), rotationY: headingYaw, color: '#38bdf8', scale: 1.0 },
  ];
  return { ninja, roblox, props };
}
