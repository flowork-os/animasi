import * as THREE from 'three';
import type { BattleKillFeedEntry, BattleMinimapBlip } from '../../sim/battleHud.ts';
import { createSceneObjectFromCatalog } from '../../sim/catalog.ts';
import { sampleTerrainHeight } from '../../sim/physics.ts';
import {
  buildSimpleAudioCue,
  type AudioCueEvent,
  type VideoGenConfig,
  type VideoGenPlan,
} from '../../sim/videoGen/index.ts';
import { buildSceneObjectRig, type ModelRig } from '../models.ts';
import { drawStudioOverlaysOnCanvas } from '../recordOverlays.ts';
import { animateRigLocomotion, createOverlayCanvas, resolveOrSpawnOfflineActor } from './actorHelper.ts';
import { lerpAngleRad, resolveOfflineMapPreset } from './pathMath.ts';
import type { OfflineModeDriver } from './tourDriver.ts';
import { createOfflineWorld } from './worldScene.ts';

interface EnemyUnit {
  id: string;
  name: string;
  rig: ModelRig;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnT: number;
}

interface Bolt {
  mesh: THREE.Mesh;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  life: number;
}

const ENEMY_POOL = ['robot_unit', 'gank_motor', 'tank', 'monster_titan', 'zombie_unit'];

export function createBattleOfflineDriver(config: VideoGenConfig, plan: VideoGenPlan): OfflineModeDriver {
  const seed = config.seed ?? ((Date.now() & 0xfffffff) || 2026);
  const mapId = resolveOfflineMapPreset(config.mapId, seed);
  const world = createOfflineWorld(mapId, plan.width, plan.height);
  const isPortrait = config.aspect === '9:16';
  const { canvas: composite, ctx } = createOverlayCanvas(plan.width, plan.height);
  const { obj: heroObj, rig: heroRig } = resolveOrSpawnOfflineActor(world, config.actorId);

  const arenaRadius = 38;
  const ringMesh = new THREE.Mesh(
    new THREE.RingGeometry(arenaRadius - 0.8, arenaRadius, 64),
    new THREE.MeshBasicMaterial({ color: '#f43f5e', side: THREE.DoubleSide, transparent: true, opacity: 0.65 }),
  );
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = sampleTerrainHeight(world.terrain, 0, 0) + 0.35;
  world.scene.add(ringMesh);

  const enemies: EnemyUnit[] = Array.from({ length: 5 }, (_, i) => {
    const assetId = ENEMY_POOL[i % ENEMY_POOL.length];
    const ang = (i / 5) * Math.PI * 2;
    const x = Math.cos(ang) * 26;
    const z = Math.sin(ang) * 26;
    const gy = sampleTerrainHeight(world.terrain, x, z);
    const eObj = createSceneObjectFromCatalog(assetId, { x, y: gy, z }, { visible: true });
    const rig = buildSceneObjectRig(eObj);
    rig.root.position.set(x, gy, z);
    rig.root.scale.setScalar(eObj.scale || 1);
    world.scene.add(rig.root);
    return { id: `en_${i}`, name: eObj.name, rig, x, z, hp: 100, maxHp: 100, alive: true, respawnT: 0 };
  });

  const boltGeo = new THREE.SphereGeometry(0.45, 8, 8);
  const boltMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
  const bolts: Bolt[] = [];

  let heroX = 0;
  let heroZ = 0;
  let heroYaw = 0;
  let heroHp = 100;
  let kills = 0;
  let wave = 1;
  let fireCooldown = 0.2;
  let cueSeq = 0;
  const feed: BattleKillFeedEntry[] = [];
  const audioCues: AudioCueEvent[] = [];

  const renderFrame = (frameIndex: number) => {
    const dt = plan.dt;
    const clockSec = frameIndex * dt;

    // Hero orbits and strafes near the closest active enemy
    const aliveList = enemies.filter((e) => e.alive);
    const nearest = aliveList.sort((a, b) => Math.hypot(a.x - heroX, a.z - heroZ) - Math.hypot(b.x - heroX, b.z - heroZ))[0];
    const orbitAng = clockSec * 0.55;
    heroX = Math.cos(orbitAng) * 10;
    heroZ = Math.sin(orbitAng) * 10;
    const heroY = sampleTerrainHeight(world.terrain, heroX, heroZ);

    if (nearest) {
      heroYaw = lerpAngleRad(heroYaw, Math.atan2(nearest.x - heroX, nearest.z - heroZ), Math.min(1, dt * 8));
      fireCooldown -= dt;
      if (fireCooldown <= 0) {
        fireCooldown = 0.34;
        const dx = nearest.x - heroX;
        const dz = nearest.z - heroZ;
        const len = Math.max(0.01, Math.hypot(dx, dz));
        const mesh = new THREE.Mesh(boltGeo, boltMat);
        mesh.position.set(heroX, heroY + 2, heroZ);
        world.scene.add(mesh);
        bolts.push({ mesh, x: heroX, y: heroY + 2, z: heroZ, vx: (dx / len) * 46, vy: 0, vz: (dz / len) * 46, life: 1.4 });
      }
    }

    heroRig.root.position.set(heroX, heroY, heroZ);
    heroRig.root.rotation.set(0, heroYaw, 0);
    animateRigLocomotion(heroRig, 12, clockSec, dt);

    // Move enemies toward hero softly
    for (const e of enemies) {
      if (!e.alive) {
        e.respawnT -= dt;
        if (e.respawnT <= 0) {
          const a = (clockSec * 1.7 + enemies.indexOf(e) * 1.3) % (Math.PI * 2);
          e.x = Math.cos(a) * 28;
          e.z = Math.sin(a) * 28;
          e.hp = e.maxHp;
          e.alive = true;
          e.rig.root.visible = true;
        }
        continue;
      }
      const dx = heroX - e.x;
      const dz = heroZ - e.z;
      const d = Math.hypot(dx, dz);
      if (d > 7.5) {
        e.x += (dx / d) * 3.8 * dt;
        e.z += (dz / d) * 3.8 * dt;
      } else {
        heroHp = Math.max(35, heroHp - dt * 4);
      }
      const ey = sampleTerrainHeight(world.terrain, e.x, e.z);
      e.rig.root.position.set(e.x, ey, e.z);
      e.rig.root.rotation.y = Math.atan2(dx, dz);
      animateRigLocomotion(e.rig, 5, clockSec, dt);
    }

    // Step plasma bolts & hit detection
    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i];
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.y = sampleTerrainHeight(world.terrain, b.x, b.z) + 2;
      b.mesh.position.set(b.x, b.y, b.z);
      b.life -= dt;
      let hit = false;
      for (const e of enemies) {
        if (!e.alive) continue;
        if (Math.hypot(e.x - b.x, e.z - b.z) < 2.9) {
          e.hp -= 35;
          hit = true;
          if (e.hp <= 0) {
            e.alive = false;
            e.respawnT = 2.6;
            e.rig.root.visible = false;
            kills += 1;
            wave = 1 + Math.floor(kills / 5);
            heroHp = Math.min(100, heroHp + 12);
            feed.unshift({
              id: `k_${kills}`,
              killer: heroObj.name,
              victim: e.name,
              weaponTag: 'PLASMA',
              heroInvolved: 'killer',
              createdAt: clockSec,
            });
            if (feed.length > 4) feed.pop();
            audioCues.push(buildSimpleAudioCue('/sfx/aksi/sorak/cheer_01.wav', clockSec, cueSeq++, 'sfx'));
          }
          break;
        }
      }
      if (hit || b.life <= 0) {
        world.scene.remove(b.mesh);
        bolts.splice(i, 1);
      }
    }
    while (feed.length > 0 && clockSec - feed[feed.length - 1].createdAt > 5.5) feed.pop();

    const camBack = isPortrait ? 16 : 18.5;
    world.camera.position.lerp(
      new THREE.Vector3(heroX - Math.sin(heroYaw) * camBack, heroY + (isPortrait ? 10 : 8.5), heroZ - Math.cos(heroYaw) * camBack),
      Math.min(1, dt * 4.5),
    );
    world.camera.lookAt(heroX + Math.sin(heroYaw) * 6, heroY + 2, heroZ + Math.cos(heroYaw) * 6);

    const blips: BattleMinimapBlip[] = enemies
      .filter((e) => e.alive)
      .map((e) => ({
        id: e.id,
        kind: 'rival',
        nx: Math.max(-1, Math.min(1, (e.x - heroX) / arenaRadius)),
        ny: Math.max(-1, Math.min(1, (e.z - heroZ) / arenaRadius)),
      }));

    world.renderer.render(world.scene, world.camera);
    ctx.drawImage(world.renderer.domElement, 0, 0, plan.width, plan.height);
    drawStudioOverlaysOnCanvas(ctx, plan.width, plan.height, {
      isPortrait,
      spellingActive: false,
      spellingHud: null,
      birthdayActive: false,
      birthdayBannerText: '',
      birthdayFinale: null,
      driverCtaMsg: null,
      rescueSubtitle: null,
      eduPopup: null,
      quizBanner: null,
      battleHud: {
        username: heroObj.name,
        hpPct: Math.round(heroHp),
        kills,
        wave,
        mode: 'AI ARENA',
        enemiesLeft: enemies.filter((e) => e.alive).length,
        compassDeg: Math.round(((heroYaw * 180) / Math.PI + 360) % 360),
        radarSweepDeg: (clockSec * 140) % 360,
        minimapBlips: blips,
        killFeed: feed.map((f) => ({ ...f })),
        score: kills * 100,
        comboCount: kills % 5,
      },
    });
  };

  return {
    canvas: composite,
    audioCues,
    mapId,
    renderFrame,
    dispose: () => {
      boltGeo.dispose();
      boltMat.dispose();
      world.dispose();
    },
  };
}
