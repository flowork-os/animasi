import * as THREE from 'three';
import { buildSceneObjectRig, type ModelRig } from './models.ts';
import type { SceneObject } from '../sim/types.ts';
import {
  getSoundQuizLabel,
  type GuessSoundEpisodePlan,
  type GuessSoundRound,
  type SoundQuizActorMeta,
} from '../sim/eduModes/guessSound.ts';
import type { EpisodeLang } from '../sim/eduAutoDirector.ts';

export interface GuessSoundDrivePose {
  trackT: number;
  speedNorm: number;
  stoppedAtGarage: boolean;
  revealed: boolean;
  glowPulse: number;
}

interface MysteryGarageBay {
  roundIndex: number;
  group: THREE.Group;
  marqueeMat: THREE.MeshStandardMaterial;
  glowMat: THREE.MeshStandardMaterial;
  beaconMat: THREE.MeshStandardMaterial;
  stopStripMat: THREE.MeshStandardMaterial;
  accentHex: string;
  revealed: boolean;
  round: GuessSoundRound;
}

export interface GuessSoundStageHandle {
  root: THREE.Group;
  populateEpisode: (
    plan: GuessSoundEpisodePlan,
    groundSampler: (x: number, z: number) => number,
  ) => void;
  setActiveRound: (
    round: GuessSoundRound,
    groundSampler: (x: number, z: number) => number,
    lang: EpisodeLang,
  ) => void;
  updatePose: (
    round: GuessSoundRound,
    pose: GuessSoundDrivePose,
    clockSec: number,
    dt: number,
    groundSampler: (x: number, z: number) => number,
    lang: EpisodeLang,
  ) => void;
  getActorWorldPos: () => THREE.Vector3;
  disposeActors: () => void;
}

function createMarqueeTexture(
  mode: 'mystery' | 'reveal',
  accentHex: string,
  badgeNumber: number,
  actor?: SoundQuizActorMeta,
  lang: EpisodeLang = 'id',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Rich dark slate backdrop with high-contrast sponsor-grade frame
    ctx.fillStyle = mode === 'reveal' ? '#064e3b' : '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Hazard/sport diagonal stripes along top & bottom trims
    ctx.fillStyle = mode === 'reveal' ? '#34d399' : accentHex;
    ctx.fillRect(0, 0, canvas.width, 28);
    ctx.fillRect(0, canvas.height - 28, canvas.width, 28);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 36, canvas.width - 36, canvas.height - 72);

    // Round medallion on left
    ctx.fillStyle = mode === 'reveal' ? '#34d399' : accentHex;
    ctx.beginPath();
    ctx.arc(110, 160, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 56px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(badgeNumber), 110, 164);

    if (mode === 'mystery' || !actor) {
      ctx.fillStyle = '#fef08a';
      ctx.font = '900 108px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('?  ?  ?', 540, 134);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '800 38px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(lang === 'en' ? 'STOP • GUESS THE NAME!' : 'STOP • TEBAK NAMANYA!', 540, 224);
    } else {
      const label = getSoundQuizLabel(actor, lang).toUpperCase();
      ctx.font = '104px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
      ctx.fillText(actor.emoji, 248, 162);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      const fontSize = label.length > 14 ? 54 : label.length > 10 ? 64 : 74;
      ctx.font = `900 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText(label, 336, 136);

      const hint = lang === 'en' ? actor.soundHintEn : actor.soundHintId;
      ctx.fillStyle = '#fde047';
      ctx.font = '800 36px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(hint || (lang === 'en' ? 'CORRECT!' : 'BENAR!'), 336, 218);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createStopPadTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 512, 512);

    // Outer yellow/white stop frame
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 24;
    ctx.strokeRect(20, 20, 472, 472);

    // Dashed inner track guides
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 10;
    ctx.setLineDash([28, 22]);
    ctx.beginPath();
    ctx.moveTo(120, 32);
    ctx.lineTo(120, 480);
    ctx.moveTo(392, 32);
    ctx.lineTo(392, 480);
    ctx.stroke();
    ctx.setLineDash([]);

    // Bold STOP bar facing incoming lane (+Z = bottom of pad texture)
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(52, 370, 408, 92);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 68px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('STOP', 256, 418);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildGarageBay(
  round: GuessSoundRound,
  lang: EpisodeLang,
  groundY: number,
  sharedStopTex: THREE.CanvasTexture,
): MysteryGarageBay {
  const accentHex = round.garageColor.hex;
  const group = new THREE.Group();
  group.name = `gs_garage_${round.roundIndex}`;
  group.position.set(round.stopPos.x, groundY, round.stopPos.z);
  group.rotation.y = round.headingRotY;

  const frameMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.42,
    metalness: 0.55,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    roughness: 0.58,
    metalness: 0.25,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.6,
    roughness: 0.25,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    emissive: '#facc15',
    emissiveIntensity: 0.5,
    roughness: 0.2,
  });
  const stopStripMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#ef4444',
    emissiveIntensity: 0.35,
    roughness: 0.35,
  });

  // Ground STOP pad (open drive-through lane so actor rolls IN from +Z and OUT to -Z!)
  const padMat = new THREE.MeshStandardMaterial({
    map: sharedStopTex,
    roughness: 0.72,
    metalness: 0.05,
  });
  const pad = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.14, 10.6), padMat);
  pad.position.set(0, 0.07, 0);
  pad.receiveShadow = true;
  group.add(pad);

  // Subtle entrance & exit aprons painted onto the lane
  const apronMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.8,
  });
  const apronGeo = new THREE.BoxGeometry(6.8, 0.08, 22.0);
  const entryApron = new THREE.Mesh(apronGeo, apronMat);
  entryApron.position.set(0, 0.04, 15.5);
  entryApron.receiveShadow = true;
  const exitApron = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.08, 15.0), apronMat);
  exitApron.position.set(0, 0.04, -12.5);
  exitApron.receiveShadow = true;
  group.add(entryApron, exitApron);

  // Glowing side curb rails guiding actor cleanly past the reklame to STOP
  const dashMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#facc15',
    emissiveIntensity: 0.22,
    roughness: 0.4,
  });
  const dashGeo = new THREE.BoxGeometry(0.45, 0.1, 2.6);
  for (let d = 0; d < 5; d++) {
    const dash = new THREE.Mesh(dashGeo, dashMat);
    dash.position.set(0, 0.09, 8.2 + d * 4.4);
    group.add(dash);
  }

  // Open drive-through arch pillars (wide enough for buses/tanks/animals)
  const pillarGeo = new THREE.BoxGeometry(1.0, 6.2, 1.35);
  const positions: Array<[number, number]> = [
    [-4.3, 3.2],
    [4.3, 3.2],
    [-4.3, -3.2],
    [4.3, -3.2],
  ];
  for (const [px, pz] of positions) {
    const p = new THREE.Mesh(pillarGeo, frameMat);
    p.position.set(px, 3.1, pz);
    p.castShadow = true;
    p.receiveShadow = true;
    group.add(p);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.65, 1.48), glowMat);
    trim.position.set(px, 1.1, pz);
    group.add(trim);
  }

  // Partial low side accent rails (open feel for camera angles!)
  const sideBeamGeo = new THREE.BoxGeometry(0.55, 0.85, 6.4);
  const railL = new THREE.Mesh(sideBeamGeo, wallMat);
  railL.position.set(-4.35, 3.0, 0);
  railL.castShadow = true;
  const railR = new THREE.Mesh(sideBeamGeo, wallMat);
  railR.position.set(4.35, 3.0, 0);
  railR.castShadow = true;
  group.add(railL, railR);

  // Stop bar glowing strip on the front entrance edge
  const stopBar = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.16, 0.55), stopStripMat);
  stopBar.position.set(0, 0.14, 4.9);
  group.add(stopBar);

  // Elevated canopy roof (leaves open drive-through clearance ~5.8m)
  const roof = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.95, 8.2), frameMat);
  roof.position.set(0, 6.45, 0);
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);

  // Glowing neon fascia wrapping the canopy
  const fasciaF = new THREE.Mesh(new THREE.BoxGeometry(10.35, 0.34, 0.28), glowMat);
  fasciaF.position.set(0, 6.08, 4.12);
  const fasciaB = new THREE.Mesh(new THREE.BoxGeometry(10.35, 0.34, 0.28), glowMat);
  fasciaB.position.set(0, 6.08, -4.12);
  group.add(fasciaF, fasciaB);

  // Roof corner warning beacons
  const beaconGeo = new THREE.CylinderGeometry(0.32, 0.4, 0.5, 16);
  const bL = new THREE.Mesh(beaconGeo, beaconMat);
  bL.position.set(-4.2, 7.18, 3.3);
  const bR = new THREE.Mesh(beaconGeo, beaconMat);
  bR.position.set(4.2, 7.18, 3.3);
  group.add(bL, bR);

  // Double-sided overhead Marquee sign (`? ? ?` -> `EMOJI + NAMA` on reveal)
  const marqueeTex = createMarqueeTexture('mystery', accentHex, round.roundIndex + 1, undefined, lang);
  const marqueeMat = new THREE.MeshStandardMaterial({
    map: marqueeTex,
    roughness: 0.28,
    metalness: 0.08,
    emissive: '#ffffff',
    emissiveMap: marqueeTex,
    emissiveIntensity: 0.25,
  });
  const signFrameMat = frameMat;
  const marqueeBox = new THREE.Mesh(
    new THREE.BoxGeometry(9.2, 2.85, 0.46),
    [signFrameMat, signFrameMat, signFrameMat, signFrameMat, marqueeMat, marqueeMat],
  );
  marqueeBox.position.set(0, 8.35, 3.55);
  marqueeBox.castShadow = true;
  group.add(marqueeBox);

  // Rear support struts connecting roof to marquee
  const strutGeo = new THREE.BoxGeometry(0.35, 1.3, 0.35);
  const sL = new THREE.Mesh(strutGeo, frameMat);
  sL.position.set(-3.2, 7.0, 3.4);
  const sR = new THREE.Mesh(strutGeo, frameMat);
  sR.position.set(3.2, 7.0, 3.4);
  group.add(sL, sR);

  return {
    roundIndex: round.roundIndex,
    group,
    marqueeMat,
    glowMat,
    beaconMat,
    stopStripMat,
    accentHex,
    revealed: false,
    round,
  };
}

function makeTempSceneObject(assetId: string, color: string, idx: number): SceneObject {
  return {
    id: `gs_actor_${idx}_${assetId}`,
    name: assetId,
    assetId,
    category: 'kendaraan',
    interaction: 'vehicle',
    position: { x: 0, y: 0, z: 0 },
    rotationY: 0,
    scale: 1,
    color,
    visible: true,
    waypoints: [],
    halfExtents: { x: 1.5, y: 1.5, z: 2.5 },
    mass: 1000,
    maxSpeed: 18,
  };
}

function disposeGroupMeshes(group: THREE.Group, skipTex?: THREE.Texture): void {
  group.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    child.geometry.dispose();
    const mats = Array.isArray(child.material) ? child.material : [child.material];
    for (const m of mats) {
      if (m instanceof THREE.MeshStandardMaterial) {
        if (m.map && m.map !== skipTex) m.map.dispose();
        if (m.emissiveMap && m.emissiveMap !== skipTex) m.emissiveMap.dispose();
      }
      m.dispose();
    }
  });
}

/**
 * Creates the Drive-to-Garage Track 3D stage for the Tebak Suara! auto education mode:
 * - Spawns `roundCount` open drive-through Mystery Garages along a randomized lane (center/edge/diagonal)
 * - Drives a single real 3D actor rig (vehicle, aircraft, tank, boat, character, or any of the 16 3D animals/birds)
 *   from `approachPos` -> under/past the sponsor Reklame (`adAnchorPos`) -> full STOP at `stopPos` -> joyful exit!
 */
export function createGuessSoundStage(): GuessSoundStageHandle {
  const root = new THREE.Group();
  root.name = 'guess_sound_stage';
  root.visible = false;

  const garagesGroup = new THREE.Group();
  garagesGroup.name = 'gs_garages';
  const actorContainer = new THREE.Group();
  actorContainer.name = 'gs_active_actor';
  root.add(garagesGroup, actorContainer);

  const sharedStopTex = createStopPadTexture();
  let bays: MysteryGarageBay[] = [];
  let activeActorRig: ModelRig | null = null;
  let activeActorAssetId: string | null = null;
  let activeActorBaseYOffset = 0;
  let activeLang: EpisodeLang = 'id';
  const actorWorldPos = new THREE.Vector3();

  const clearActor = () => {
    if (activeActorRig) {
      actorContainer.remove(activeActorRig.root);
      activeActorRig = null;
      activeActorAssetId = null;
      activeActorBaseYOffset = 0;
    }
  };

  const clearGarages = () => {
    for (const bay of bays) {
      garagesGroup.remove(bay.group);
      disposeGroupMeshes(bay.group, sharedStopTex);
    }
    bays = [];
  };

  const disposeActors = () => {
    clearActor();
    clearGarages();
  };

  const setBayMarquee = (bay: MysteryGarageBay, revealed: boolean, lang: EpisodeLang) => {
    if (bay.revealed === revealed) return;
    bay.revealed = revealed;
    bay.marqueeMat.map?.dispose();
    const tex = createMarqueeTexture(
      revealed ? 'reveal' : 'mystery',
      bay.accentHex,
      bay.roundIndex + 1,
      revealed ? bay.round.winner : undefined,
      lang,
    );
    bay.marqueeMat.map = tex;
    bay.marqueeMat.emissiveMap = tex;
    bay.marqueeMat.emissiveIntensity = revealed ? 0.35 : 0.25;
    bay.marqueeMat.needsUpdate = true;
  };

  const setActiveRound = (
    round: GuessSoundRound,
    groundSampler: (x: number, z: number) => number,
    lang: EpisodeLang,
  ) => {
    activeLang = lang;
    clearActor();

    const rig = buildSceneObjectRig(
      makeTempSceneObject(round.winner.assetId, round.garageColor.hex, round.roundIndex),
    );
    const box = new THREE.Box3().setFromObject(rig.root);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z, 0.5);
    const isCreature =
      round.winner.family === 'bird' ||
      round.winner.family === 'animal' ||
      round.winner.family === 'wild_animal';
    const targetDim = isCreature
      ? 3.1
      : round.winner.family === 'character'
        ? 3.4
        : round.winner.family === 'air_sea'
          ? 5.6
          : 5.2;
    const fitScale = Math.min(2.1, Math.max(0.42, targetDim / maxDim));
    rig.root.scale.setScalar(fitScale);
    const fittedBox = new THREE.Box3().setFromObject(rig.root);
    activeActorBaseYOffset = -fittedBox.min.y + 0.14;

    actorContainer.add(rig.root);
    activeActorRig = rig;
    activeActorAssetId = round.winner.assetId;

    const gy = groundSampler(round.approachPos.x, round.approachPos.z);
    actorContainer.position.set(round.approachPos.x, gy + activeActorBaseYOffset, round.approachPos.z);
    actorContainer.rotation.set(0, round.headingRotY, 0);
    actorWorldPos.copy(actorContainer.position);

    const bay = bays.find((b) => b.roundIndex === round.roundIndex);
    if (bay) {
      setBayMarquee(bay, false, lang);
    }
  };

  const populateEpisode = (
    plan: GuessSoundEpisodePlan,
    groundSampler: (x: number, z: number) => number,
  ) => {
    clearGarages();
    activeLang = plan.lang;
    root.position.set(0, 0, 0);
    for (const round of plan.rounds) {
      const gy = groundSampler(round.stopPos.x, round.stopPos.z);
      const bay = buildGarageBay(round, plan.lang, gy, sharedStopTex);
      garagesGroup.add(bay.group);
      bays.push(bay);
    }
    if (plan.rounds[0]) {
      setActiveRound(plan.rounds[0], groundSampler, plan.lang);
    }
  };

  const updatePose = (
    round: GuessSoundRound,
    pose: GuessSoundDrivePose,
    clockSec: number,
    dt: number,
    groundSampler: (x: number, z: number) => number,
    lang: EpisodeLang,
  ) => {
    if (activeActorAssetId !== round.winner.assetId) {
      setActiveRound(round, groundSampler, lang);
    }

    // Interpolate along approachPos -> stopPos (0..1) -> exitPos (1..2)
    let px: number;
    let pz: number;
    if (pose.trackT <= 1) {
      const u = Math.max(0, pose.trackT);
      px = round.approachPos.x + (round.stopPos.x - round.approachPos.x) * u;
      pz = round.approachPos.z + (round.stopPos.z - round.approachPos.z) * u;
    } else {
      const u = Math.min(1, pose.trackT - 1);
      px = round.stopPos.x + (round.exitPos.x - round.stopPos.x) * u;
      pz = round.stopPos.z + (round.exitPos.z - round.stopPos.z) * u;
    }
    const gy = groundSampler(px, pz);

    // Subtle idle bounce or happy wiggle when revealed & celebrating
    let hopY = 0;
    let yawWiggle = 0;
    if (pose.revealed && pose.stoppedAtGarage) {
      hopY = Math.abs(Math.sin(clockSec * 5.2)) * 0.32;
      yawWiggle = Math.sin(clockSec * 3.0) * 0.14;
    } else if (!pose.stoppedAtGarage && pose.speedNorm > 0.05) {
      hopY =
        round.winner.family === 'bird'
          ? 0.55 + Math.sin(clockSec * 5.5) * 0.18
          : round.winner.family === 'air_sea' && round.winner.assetId !== 'kapal_laut'
            ? 0.7 + Math.sin(clockSec * 3.5) * 0.15
            : Math.abs(Math.sin(clockSec * 7.5)) * 0.06 * pose.speedNorm;
    } else if (pose.stoppedAtGarage && (round.winner.family === 'bird' || round.winner.family === 'animal' || round.winner.family === 'wild_animal')) {
      hopY = Math.abs(Math.sin(clockSec * 2.8)) * 0.08;
    }

    actorContainer.position.set(px, gy + activeActorBaseYOffset + hopY, pz);
    actorContainer.rotation.set(0, round.headingRotY + yawWiggle, 0);
    actorWorldPos.copy(actorContainer.position);

    // Animate rig moving parts strictly proportional to speedNorm (0 when stopped at garage!)
    if (activeActorRig) {
      const spinRate = pose.speedNorm * 8.5 * dt;
      if (spinRate > 0.0001) {
        activeActorRig.wheels.forEach((w) => {
          w.rotation.x += spinRate;
        });
      }
      activeActorRig.propellers.forEach((prop) => {
        prop.rotation.y += (pose.speedNorm > 0.05 ? 16 : 4.5) * dt;
      });
      if (activeActorRig.limbs.length > 0) {
        const swingAmp = pose.speedNorm > 0.05 ? 0.55 * pose.speedNorm : pose.revealed ? 0.38 : 0.08;
        const swingFreq = pose.speedNorm > 0.05 ? 8.0 : pose.revealed ? 6.0 : 2.2;
        activeActorRig.limbs.forEach((limb, idx) => {
          limb.rotation.x = Math.sin(clockSec * swingFreq + idx * Math.PI) * swingAmp;
        });
      }
      // Subtle siren flash for emergency vehicles when stopped at the garage or driving
      const redMeshes = activeActorRig.sirenRedMeshes ?? [];
      const blueMeshes = activeActorRig.sirenBlueMeshes ?? [];
      if (redMeshes.length > 0 || blueMeshes.length > 0) {
        const redOn = Math.floor(clockSec * 7) % 2 === 0;
        redMeshes.forEach((m) => {
          const mat = m.material as THREE.MeshStandardMaterial;
          if (mat && 'emissiveIntensity' in mat) mat.emissiveIntensity = redOn ? 2.4 : 0.2;
        });
        blueMeshes.forEach((m) => {
          const mat = m.material as THREE.MeshStandardMaterial;
          if (mat && 'emissiveIntensity' in mat) mat.emissiveIntensity = redOn ? 0.2 : 2.4;
        });
      }
    }

    // Update active garage glow, STOP bar, beacons & marquee reveal
    for (const bay of bays) {
      const isCurrent = bay.roundIndex === round.roundIndex;
      if (!isCurrent) {
        bay.glowMat.emissiveIntensity = 0.25;
        bay.beaconMat.emissiveIntensity = 0.2;
        bay.stopStripMat.emissiveIntensity = 0.15;
        continue;
      }
      bay.glowMat.emissiveIntensity = pose.glowPulse;
      bay.beaconMat.emissiveIntensity = pose.stoppedAtGarage
        ? 0.4 + Math.abs(Math.sin(clockSec * 6.0)) * 1.4
        : 0.45;
      bay.stopStripMat.color.set(pose.revealed ? '#10b981' : '#ef4444');
      bay.stopStripMat.emissive.set(pose.revealed ? '#10b981' : '#ef4444');
      bay.stopStripMat.emissiveIntensity = pose.stoppedAtGarage ? 1.15 : 0.4;
      setBayMarquee(bay, pose.revealed, activeLang);
    }
  };

  return {
    root,
    populateEpisode,
    setActiveRound,
    updatePose,
    getActorWorldPos: () => actorWorldPos.clone(),
    disposeActors,
  };
}
