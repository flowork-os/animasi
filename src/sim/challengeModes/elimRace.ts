import { clampCoord, type ChallengeSpawnSpec } from './obstacleAndChase.ts';

const ELIMINATION_RACER_SPECS = [
  { assetId: 'sport_car', name: 'Pembalap Merah', color: '#ef4444' },
  { assetId: 'suv_offroad', name: 'Pembalap Biru', color: '#0ea5e9' },
  { assetId: 'police_car', name: 'Pembalap Polisi', color: '#1e3a8a' },
  { assetId: 'monster_truck', name: 'Pembalap Monster', color: '#dc2626' },
  { assetId: 'tank_mini', name: 'Pembalap Tank', color: '#4d7c0f' },
  { assetId: 'dump_truck', name: 'Pembalap Kuning', color: '#eab308' },
] as const;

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
    props.push(
      { assetId: 'traffic_cone', name: `Track Cone L${i}`, x: clampCoord(originPos.x + fwdX * dist - rightX * 9.5, safeLim), z: clampCoord(originPos.z + fwdZ * dist - rightZ * 9.5, safeLim), rotationY: headingYaw, color: '#f97316', scale: 1.0 },
      { assetId: 'traffic_cone', name: `Track Cone R${i}`, x: clampCoord(originPos.x + fwdX * dist + rightX * 9.5, safeLim), z: clampCoord(originPos.z + fwdZ * dist + rightZ * 9.5, safeLim), rotationY: headingYaw, color: '#f97316', scale: 1.0 },
    );
  }
  props.push(
    { assetId: 'ring_gate', name: 'Gerbang Start', x: clampCoord(originPos.x + fwdX * 6, safeLim), z: clampCoord(originPos.z + fwdZ * 6, safeLim), rotationY: headingYaw, color: '#22c55e', scale: 1.45 },
    { assetId: 'ring_gate', name: 'Gerbang Finis Balap', x: clampCoord(originPos.x + fwdX * 88, safeLim), z: clampCoord(originPos.z + fwdZ * 88, safeLim), rotationY: headingYaw, color: '#facc15', scale: 1.65 },
  );
  return { racers, props };
}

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
    if (p < last.progress) last = { id: racers[i].id, progress: p };
  }
  return last;
}
