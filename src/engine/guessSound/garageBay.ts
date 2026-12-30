import * as THREE from 'three';
import type { GuessSoundRound } from '../../sim/eduModes/guessSound.ts';
import type { EpisodeLang } from '../../sim/eduAutoDirector.ts';
import { createGarageDoorTexture, createMarqueeTexture } from './textures.ts';

export interface MysteryGarageBay {
  roundIndex: number;
  group: THREE.Group;
  marqueeMat: THREE.MeshStandardMaterial;
  glowMat: THREE.MeshStandardMaterial;
  beaconMat: THREE.MeshStandardMaterial;
  stopStripMat: THREE.MeshStandardMaterial;
  shutterDoor: THREE.Mesh;
  shutterMat: THREE.MeshStandardMaterial;
  doorOpenAmount: number;
  baseX: number;
  baseZ: number;
  accentHex: string;
  revealed: boolean;
  round: GuessSoundRound;
}

export function buildGarageBay(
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

  const frameMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.42, metalness: 0.55 });
  const wallMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.58, metalness: 0.25 });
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

  const padMat = new THREE.MeshStandardMaterial({ map: sharedStopTex, roughness: 0.72, metalness: 0.05 });
  const pad = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.14, 10.6), padMat);
  pad.position.set(0, 0.07, 0);
  pad.receiveShadow = true;
  group.add(pad);

  const apronMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.8 });
  const entryApron = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.08, 22.0), apronMat);
  entryApron.position.set(0, 0.04, 15.5);
  entryApron.receiveShadow = true;
  const exitApron = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.08, 15.0), apronMat);
  exitApron.position.set(0, 0.04, -12.5);
  exitApron.receiveShadow = true;
  group.add(entryApron, exitApron);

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

  // Enclosed solid side walls and back wall so the mystery actor stays hidden inside
  const sideWallGeo = new THREE.BoxGeometry(0.62, 6.0, 7.6);
  const wallL = new THREE.Mesh(sideWallGeo, wallMat);
  wallL.position.set(-4.35, 3.0, 0);
  wallL.castShadow = true;
  wallL.receiveShadow = true;
  const wallR = new THREE.Mesh(sideWallGeo, wallMat);
  wallR.position.set(4.35, 3.0, 0);
  wallR.castShadow = true;
  wallR.receiveShadow = true;
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(9.3, 6.0, 0.62), wallMat);
  backWall.position.set(0, 3.0, -3.55);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  group.add(wallL, wallR, backWall);

  // Overhead shutter drum housing
  const headerBox = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.72, 0.9), frameMat);
  headerBox.position.set(0, 5.75, 3.45);
  group.add(headerBox);

  // Animated rollup front garage door (starts CLOSED hiding the mystery actor inside)
  const shutterTex = createGarageDoorTexture(accentHex, round.roundIndex + 1, lang);
  const shutterMat = new THREE.MeshStandardMaterial({
    map: shutterTex,
    roughness: 0.42,
    metalness: 0.2,
    emissive: '#ffffff',
    emissiveMap: shutterTex,
    emissiveIntensity: 0.36,
  });
  const shutterDoor = new THREE.Mesh(new THREE.BoxGeometry(7.9, 5.65, 0.28), shutterMat);
  shutterDoor.position.set(0, 2.86, 3.45);
  shutterDoor.castShadow = true;
  shutterDoor.receiveShadow = true;
  group.add(shutterDoor);

  const stopBar = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.16, 0.55), stopStripMat);
  stopBar.position.set(0, 0.14, 4.9);
  group.add(stopBar);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.95, 8.2), frameMat);
  roof.position.set(0, 6.45, 0);
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);

  const fasciaF = new THREE.Mesh(new THREE.BoxGeometry(10.35, 0.34, 0.28), glowMat);
  fasciaF.position.set(0, 6.08, 4.12);
  const fasciaB = new THREE.Mesh(new THREE.BoxGeometry(10.35, 0.34, 0.28), glowMat);
  fasciaB.position.set(0, 6.08, -4.12);
  group.add(fasciaF, fasciaB);

  const beaconGeo = new THREE.CylinderGeometry(0.32, 0.4, 0.5, 16);
  const bL = new THREE.Mesh(beaconGeo, beaconMat);
  bL.position.set(-4.2, 7.18, 3.3);
  const bR = new THREE.Mesh(beaconGeo, beaconMat);
  bR.position.set(4.2, 7.18, 3.3);
  group.add(bL, bR);

  const marqueeTex = createMarqueeTexture('mystery', accentHex, round.roundIndex + 1, undefined, lang);
  const marqueeMat = new THREE.MeshStandardMaterial({
    map: marqueeTex,
    roughness: 0.28,
    metalness: 0.08,
    emissive: '#ffffff',
    emissiveMap: marqueeTex,
    emissiveIntensity: 0.25,
  });
  const marqueeBox = new THREE.Mesh(
    new THREE.BoxGeometry(9.2, 2.85, 0.46),
    [frameMat, frameMat, frameMat, frameMat, marqueeMat, marqueeMat],
  );
  marqueeBox.position.set(0, 8.35, 3.55);
  marqueeBox.castShadow = true;
  group.add(marqueeBox);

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
    shutterDoor,
    shutterMat,
    doorOpenAmount: 0,
    baseX: round.stopPos.x,
    baseZ: round.stopPos.z,
    accentHex,
    revealed: false,
    round,
  };
}

export function disposeGroupMeshes(group: THREE.Group, skipTex?: THREE.Texture): void {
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
