import * as THREE from 'three';
import { sampleTerrainHeight } from '../../sim/physics.ts';
import {
  buildSimpleAudioCue,
  resolveLetterAudioUrl,
  type AudioCueEvent,
  type VideoGenConfig,
  type VideoGenPlan,
} from '../../sim/videoGen/index.ts';
import { drawStudioOverlaysOnCanvas } from '../recordOverlays.ts';
import { animateRigLocomotion, createOverlayCanvas, resolveOrSpawnOfflineActor } from './actorHelper.ts';
import { lerpAngleRad, resolveOfflineMapPreset } from './pathMath.ts';
import type { OfflineModeDriver } from './tourDriver.ts';
import { createOfflineWorld } from './worldScene.ts';

const PALETTE = ['#f59e0b', '#38bdf8', '#22c55e', '#f43f5e', '#a855f7', '#fb923c', '#14b8a6'];

function parseWords(raw: string | undefined, lang: 'id' | 'en'): string[] {
  const fallback = lang === 'id' ? ['MOBIL', 'BOLA', 'APEL', 'KUCING'] : ['CAR', 'BALL', 'APPLE', 'CAT'];
  if (!raw || !raw.trim()) return fallback;
  const list = raw
    .split(/[,;\n]+/)
    .map((w) => w.trim().toUpperCase().replace(/[^A-Z0-9]/g, ''))
    .filter((w) => w.length >= 2 && w.length <= 12);
  return list.length > 0 ? list : fallback;
}

function makeLetterTileMesh(letter: string, colorHex: string): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 2.6, 0.7),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.15, emissive: colorHex, emissiveIntensity: 0.18 }),
  );
  base.position.y = 1.6;
  base.castShadow = true;
  g.add(base);

  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const cx = c.getContext('2d');
  if (cx) {
    cx.fillStyle = '#0f172a';
    cx.fillRect(14, 14, 228, 228);
    cx.fillStyle = '#f8fafc';
    cx.font = '900 164px system-ui, sans-serif';
    cx.textAlign = 'center';
    cx.textBaseline = 'middle';
    cx.fillText(letter, 128, 136);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const faceMat = new THREE.MeshBasicMaterial({ map: tex });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), faceMat);
  front.position.set(0, 1.6, 0.37);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), faceMat);
  back.position.set(0, 1.6, -0.37);
  back.rotation.y = Math.PI;
  g.add(front, back);
  return g;
}

export function createSpellOfflineDriver(config: VideoGenConfig, plan: VideoGenPlan): OfflineModeDriver {
  const seed = config.seed ?? ((Date.now() & 0xfffffff) || 2026);
  const mapId = resolveOfflineMapPreset(config.mapId, seed);
  const world = createOfflineWorld(mapId, plan.width, plan.height);
  const isPortrait = config.aspect === '9:16';
  const { canvas: composite, ctx } = createOverlayCanvas(plan.width, plan.height);
  const { rig } = resolveOrSpawnOfflineActor(world, config.actorId);

  const words = parseWords(config.customWordInput, config.lang);
  const stageGroup = new THREE.Group();
  world.scene.add(stageGroup);

  const letterSpacing = 13.5;
  let wordIdx = 0;
  let letterIdx = 0;
  let collected = 0;
  let celebrateT = 0;
  let actorPos = { x: -8, z: 0 };
  let actorYaw = Math.PI / 2;
  let cueSeq = 0;
  let nodes: Array<{ char: string; x: number; z: number; color: string; mesh: THREE.Group }> = [];
  const audioCues: AudioCueEvent[] = [];

  const loadWord = (idx: number) => {
    while (stageGroup.children.length > 0) stageGroup.remove(stageGroup.children[0]);
    const word = words[idx % words.length];
    const half = ((word.length - 1) * letterSpacing) / 2;
    nodes = Array.from(word).map((ch, i) => {
      const x = -half + i * letterSpacing;
      const z = Math.sin(i * 0.9) * 5.5;
      const color = PALETTE[i % PALETTE.length];
      const y = sampleTerrainHeight(world.terrain, x, z);
      const mesh = makeLetterTileMesh(ch, color);
      mesh.position.set(x, y, z);
      stageGroup.add(mesh);
      return { char: ch, x, z, color, mesh };
    });
    letterIdx = 0;
    collected = 0;
    actorPos = { x: nodes[0].x - 10, z: nodes[0].z + 2 };
  };
  loadWord(0);

  const renderFrame = (frameIndex: number) => {
    const dt = plan.dt;
    const clockSec = frameIndex * dt;
    const word = words[wordIdx % words.length];
    let speed = 0;
    let secToNext = 0;

    if (celebrateT > 0) {
      celebrateT -= dt;
      if (celebrateT <= 0) {
        wordIdx += 1;
        loadWord(wordIdx);
      }
    } else {
      const target = nodes[letterIdx];
      const dx = target.x - actorPos.x;
      const dz = target.z - actorPos.z;
      const dist = Math.hypot(dx, dz);
      actorYaw = lerpAngleRad(actorYaw, Math.atan2(dx, dz), Math.min(1, dt * 8));
      speed = 11.5;
      secToNext = Math.max(0, dist / speed);
      if (dist > 1.8) {
        actorPos.x += (dx / dist) * speed * dt;
        actorPos.z += (dz / dist) * speed * dt;
      } else {
        target.mesh.scale.setScalar(0.15);
        const u = resolveLetterAudioUrl(target.char, config.lang);
        if (u) audioCues.push(buildSimpleAudioCue(u, clockSec, cueSeq++, 'voice'));
        collected = letterIdx + 1;
        if (collected >= nodes.length) {
          audioCues.push(buildSimpleAudioCue('/sfx/aksi/sorak/cheer_01.wav', clockSec, cueSeq++, 'sfx'));
          celebrateT = 1.6;
        } else {
          letterIdx += 1;
        }
      }
    }

    for (let i = 0; i < nodes.length; i++) {
      if (i < collected) continue;
      const n = nodes[i];
      n.mesh.position.y = sampleTerrainHeight(world.terrain, n.x, n.z) + Math.sin(clockSec * 3.5 + i) * 0.35;
      n.mesh.rotation.y = Math.sin(clockSec * 1.4 + i) * 0.28;
    }

    const gy = sampleTerrainHeight(world.terrain, actorPos.x, actorPos.z);
    rig.root.position.set(actorPos.x, gy + (celebrateT > 0 ? Math.abs(Math.sin(clockSec * 9)) * 1.2 : 0), actorPos.z);
    rig.root.rotation.set(0, actorYaw, 0);
    animateRigLocomotion(rig, speed, clockSec, dt);

    const back = isPortrait ? 15 : 16;
    world.camera.position.lerp(
      new THREE.Vector3(actorPos.x - Math.sin(actorYaw) * back, gy + (isPortrait ? 8.5 : 7), actorPos.z - Math.cos(actorYaw) * back),
      Math.min(1, dt * 4.5),
    );
    world.camera.lookAt(actorPos.x + Math.sin(actorYaw) * 4, gy + 1.8, actorPos.z + Math.cos(actorYaw) * 4);

    world.renderer.render(world.scene, world.camera);
    ctx.drawImage(world.renderer.domElement, 0, 0, plan.width, plan.height);
    drawStudioOverlaysOnCanvas(ctx, plan.width, plan.height, {
      isPortrait,
      spellingActive: true,
      spellingHud: {
        word,
        wordIndex: wordIdx % words.length,
        totalWords: words.length,
        hitCount: collected,
        nextLetterIndex: letterIdx,
        secToNextLetter: secToNext,
        phase: celebrateT > 0 ? 'celebrating' : collected === 0 ? 'approach' : 'driving',
        colors: nodes.map((n) => n.color),
      },
      birthdayActive: false,
      birthdayBannerText: '',
      birthdayFinale: null,
      driverCtaMsg: null,
      rescueSubtitle: null,
      eduPopup: null,
      quizBanner: null,
    });
  };

  return { canvas: composite, audioCues, mapId, renderFrame, dispose: () => { world.dispose(); } };
}
