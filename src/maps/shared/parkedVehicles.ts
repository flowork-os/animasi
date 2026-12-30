import type { SceneObject } from '../../sim/types.ts';
import { getObjectPlugin } from '../../objects/registry.ts';
import { PARKABLE_VEHICLE_ASSET_IDS } from '../../sim/actorModes.ts';
import { spawnObj, type MapTerrainSpawnOpts } from './core.ts';

export function populateScatteredParkedVehicles(
  list: SceneObject[],
  mapSize: number,
  seedBase: number,
  opts?: MapTerrainSpawnOpts & {
    avoidTunnel?: { x: number; z: number };
    avoidOval?: { rx: number; rz: number; band?: number };
  },
): void {
  const existingAssets = new Set(list.map((o) => o.assetId));
  const missing = PARKABLE_VEHICLE_ASSET_IDS.filter((id) => !existingAssets.has(id));
  if (missing.length === 0) return;

  const maxR = Math.max(46, Math.min(132, mapSize * 0.34));
  const minR = 11;
  const avoidTunnel = opts?.avoidTunnel;
  const avoidOval = opts?.avoidOval;
  const ovalBand = avoidOval?.band ?? 7.0;
  const getHeight = opts?.getHeight;
  const waterLevel = opts?.waterLevel ?? null;
  const minGroundY = opts?.minGroundY;
  const targetNearSpawn = opts?.nearSpawnCount ?? 3;

  const countNearSpawnParkedGround = () =>
    list.filter(
      (o) =>
        o.isParked &&
        o.interaction === 'vehicle' &&
        o.assetId !== 'kapal_laut' &&
        Math.hypot(o.position.x, o.position.z) < 40,
    ).length;

  const isGroundSlopeSafe = (tx: number, tz: number, gy: number, maxDelta: number): boolean => {
    if (!getHeight) return true;
    const probe = 3.0;
    return (
      Math.max(
        Math.abs(getHeight(tx + probe, tz) - gy),
        Math.abs(getHeight(tx - probe, tz) - gy),
        Math.abs(getHeight(tx, tz + probe) - gy),
        Math.abs(getHeight(tx, tz - probe) - gy),
      ) <= maxDelta
    );
  };

  const isTerrainValidForAsset = (tx: number, tz: number, assetId: string, strictSlope = true): boolean => {
    if (!getHeight) return true;
    const gy = getHeight(tx, tz);
    if (assetId === 'kapal_laut') {
      return waterLevel !== null ? gy < waterLevel - 0.15 : isGroundSlopeSafe(tx, tz, gy, strictSlope ? 1.8 : 3.2);
    }
    if (waterLevel !== null) {
      if (gy < waterLevel + 0.35) return false;
      const cellPad = Math.max(4.5, mapSize / 64);
      const minProbe = Math.min(
        getHeight(tx + cellPad, tz), getHeight(tx - cellPad, tz),
        getHeight(tx, tz + cellPad), getHeight(tx, tz - cellPad),
      );
      if (minProbe < waterLevel + 0.35) return false;
    }
    if (minGroundY !== undefined && gy < minGroundY) return false;
    return isGroundSlopeSafe(tx, tz, gy, strictSlope ? 1.9 : 3.4);
  };

  const isSpotBlocked = (tx: number, tz: number, selfPad: number): boolean => {
    if (avoidTunnel && Math.hypot(tx - avoidTunnel.x, tz - avoidTunnel.z) < 12) return true;
    if (avoidOval) {
      const e = Math.hypot(tx / Math.max(10, avoidOval.rx), tz / Math.max(10, avoidOval.rz));
      if (Math.abs(e - 1) * ((avoidOval.rx + avoidOval.rz) * 0.5) < ovalBand) return true;
    }
    return list.some((o) => {
      if (o.assetId === 'hot_air_balloon' || o.assetId === 'ring_gate') return false;
      if (o.assetId === 'road_strip') return Math.abs(tx - o.position.x) < 5.6 + selfPad * 0.45 && Math.abs(tz - o.position.z) < 7.2;
      const isVeh = o.interaction === 'vehicle' || o.interaction === 'aircraft' || o.interaction === 'trailer';
      const oRad = Math.max(o.halfExtents.x, o.halfExtents.z) * o.scale;
      return Math.hypot(o.position.x - tx, o.position.z - tz) < (isVeh ? Math.max(9.2, oRad + selfPad + 2.8) : oRad + selfPad + 1.8);
    });
  };

  const goldenAngle = 2.399963229728653;
  const baseAngle = (seedBase * 1.13) % (Math.PI * 2);
  const nearPriority = new Set([
    'sport_car', 'suv_offroad', 'police_car', 'pickup_raptor', 'gank_motor',
    'supercar_svj', 'suv_g63', 'monster_truck', 'ambulance', 'fire_truck',
  ]);
  const orderedMissing = [...missing.filter((id) => nearPriority.has(id)), ...missing.filter((id) => !nearPriority.has(id))];

  orderedMissing.forEach((assetId, idx) => {
    const item = getObjectPlugin(assetId);
    if (!item) return;
    const selfPad = Math.max(item.halfExtents.x, item.halfExtents.z) * item.defaultScale;
    const wantNearSpawn = item.interaction === 'vehicle' && assetId !== 'kapal_laut' && countNearSpawnParkedGround() < targetNearSpawn;
    const t = orderedMissing.length > 1 ? idx / (orderedMissing.length - 1) : 0.5;
    const prefR = wantNearSpawn ? 12 + (idx % 3) * 4.5 : minR + 6 + Math.sqrt(t) * (maxR - (minR + 6));
    const prefAng = baseAngle + idx * goldenAngle;

    let chosenX = Number((Math.cos(prefAng) * prefR).toFixed(1));
    let chosenZ = Number((Math.sin(prefAng) * prefR).toFixed(1));
    let found = !isSpotBlocked(chosenX, chosenZ, selfPad) && isTerrainValidForAsset(chosenX, chosenZ, assetId, true);

    if (!found && wantNearSpawn) {
      outerNear: for (const r of [11, 15, 19, 23, 27, 32, 36]) {
        for (let step = 0; step < 20; step++) {
          const ang = prefAng + (step / 20) * Math.PI * 2;
          const tx = Number((Math.cos(ang) * r).toFixed(1)), tz = Number((Math.sin(ang) * r).toFixed(1));
          if (!isSpotBlocked(tx, tz, selfPad) && isTerrainValidForAsset(tx, tz, assetId, true)) {
            chosenX = tx; chosenZ = tz; found = true; break outerNear;
          }
        }
      }
    }

    if (!found) {
      for (let attempt = 1; attempt <= 96; attempt++) {
        const ang = prefAng + attempt * 0.72;
        const r = attempt > 64 ? minR + ((attempt - 64) / 32) * (maxR * 0.6) : Math.min(maxR, Math.max(minR, prefR + ((attempt % 9) - 4) * 9.5 + (attempt > 36 ? -18 : 0)));
        const tx = Number((Math.cos(ang) * r).toFixed(1)), tz = Number((Math.sin(ang) * r).toFixed(1));
        if (!isSpotBlocked(tx, tz, selfPad) && isTerrainValidForAsset(tx, tz, assetId, attempt <= 64)) {
          chosenX = tx; chosenZ = tz; found = true; break;
        }
      }
    }

    if (!found && getHeight) {
      outerFallback: for (const r of [14, 22, 30, 38, 46, 56, 68, 82, 98, 114]) {
        for (let step = 0; step < 24; step++) {
          const ang = prefAng + (step / 24) * Math.PI * 2;
          const tx = Number((Math.cos(ang) * r).toFixed(1)), tz = Number((Math.sin(ang) * r).toFixed(1));
          if (isTerrainValidForAsset(tx, tz, assetId, false)) { chosenX = tx; chosenZ = tz; break outerFallback; }
        }
      }
    }

    const rawY = getHeight ? getHeight(chosenX, chosenZ) : 0;
    const y = assetId === 'kapal_laut' && waterLevel !== null && rawY < waterLevel ? Number((waterLevel - 0.12).toFixed(2)) : Number(rawY.toFixed(2));
    list.push(spawnObj(assetId, { x: chosenX, y, z: chosenZ }, {
      id: `parked_${assetId}`, name: item.name,
      rotationY: Number((((seedBase + idx * 17) % 16) / 16 * Math.PI * 2).toFixed(2)),
      isParked: true, isMainVehicle: false, isSecondaryVehicle: false, waypoints: [],
    }));
  });
}
