import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import { buildProfileExtrude } from '../../../engine/realisticCarParts.ts';

let sharedRobloxFaceTex: THREE.CanvasTexture | null = null;

function getRobloxClassicFaceTex(): THREE.CanvasTexture {
  if (sharedRobloxFaceTex) return sharedRobloxFaceTex;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.ellipse(size * 0.36, size * 0.38, size * 0.068, size * 0.115, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(size * 0.64, size * 0.38, size * 0.068, size * 0.115, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.arc(size * 0.34, size * 0.33, size * 0.02, 0, Math.PI * 2);
    ctx.arc(size * 0.62, size * 0.33, size * 0.02, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = size * 0.056;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.52, size * 0.225, 0.22 * Math.PI, 0.78 * Math.PI);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  sharedRobloxFaceTex = tex;
  return tex;
}

const objectPlugin: ObjectPlugin = {
  order: 51,
  id: 'roblox_avatar',
  name: 'Karakter Roblox',
  category: 'karakter',
  interaction: 'character',
  defaultColor: '#0284c7',
  defaultScale: 1,
  halfExtents: { x: 0.55, y: 1.32, z: 0.55 },
  mass: 85,
  maxSpeed: 12,
  tags: ['roblox', 'noob', 'karakter', 'blok', 'bazoka', 'roket', 'pukul'],
  description:
    'Karakter blok klasik Roblox Noob bertepi beveled halus, ekspresi senyum ikonik, jahitan bahu/sabuk rapi, dan Bazoka Blok berventilasi dengan roket bersirip (E).',
  build3D({ rig, bodyGroup, paintMat }) {
    const yellowMat = mat('#facc15', 0.34, 0.05);
    const greenLegMat = mat('#65a30d', 0.42, 0.04);
    const darkGreenSeam = mat('#4d7c0f', 0.5, 0.05);
    const gunMetal = mat('#1f2937', 0.32, 0.74);
    const oliveMat = mat('#3f6212', 0.5, 0.28);

    // Subtle beveled block profile helper matching authentic R6 toy feel
    const makeBevelBlock = (w: number, h: number, d: number, b = 0.032) =>
      buildProfileExtrude(
        [
          [-d / 2 + b, -h / 2 + b],
          [d / 2 - b, -h / 2 + b],
          [d / 2 - b, h / 2 - b],
          [-d / 2 + b, h / 2 - b],
        ],
        w,
        b,
        b,
        2,
      );

    // R6 Legs with soft molded edges & clean hip/boot seams (feet at y = 0)
    const legGeo = makeBevelBlock(0.49, 1.0, 0.5, 0.03);
    const legOffsets = [-0.26, 0.26];
    const legNames = ['roblox_leg_l', 'roblox_leg_r'];
    legOffsets.forEach((xOff, i) => {
      const legPivot = new THREE.Group();
      legPivot.name = legNames[i];
      legPivot.position.set(xOff, 1.0, 0);
      const legMesh = shadow(new THREE.Mesh(legGeo, greenLegMat));
      legMesh.position.y = -0.5;
      legPivot.add(legMesh);
      const soleRim = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.48), darkGreenSeam);
      soleRim.position.set(0, -0.96, 0);
      legPivot.add(soleRim);
      bodyGroup.add(legPivot);
      rig.limbs.push(legPivot);
    });

    // Classic bright blue beveled R6 torso + collar ring + subtle waist seam
    const torso = shadow(new THREE.Mesh(makeBevelBlock(1.04, 1.0, 0.52, 0.035), paintMat));
    torso.position.set(0, 1.5, 0);
    bodyGroup.add(torso);
    const beltSeam = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.07, 0.54), darkGreenSeam);
    beltSeam.position.set(0, 1.04, 0);
    bodyGroup.add(beltSeam);
    const collarRim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.035, 8, 16), yellowMat);
    collarRim.rotation.x = Math.PI / 2;
    collarRim.position.set(0, 2.0, 0);
    bodyGroup.add(collarRim);

    // Neck peg
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 14), yellowMat);
    neck.position.set(0, 2.04, 0);
    bodyGroup.add(neck);

    // Classic smooth rounded cylindrical Roblox head + crisp smile decal
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 2.34, 0);
    const headCore = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.52, 24), yellowMat));
    headGroup.add(headCore);
    const headTop = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.085, 24), yellowMat));
    headTop.position.y = 0.295;
    headGroup.add(headTop);
    const headBot = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.085, 24), yellowMat));
    headBot.position.y = -0.295;
    headGroup.add(headBot);

    const faceMat = new THREE.MeshBasicMaterial({
      map: getRobloxClassicFaceTex(),
      transparent: true,
      depthWrite: false,
    });
    const faceGeo = new THREE.CylinderGeometry(0.326, 0.326, 0.5, 20, 1, true, Math.PI - 0.88, 1.76);
    headGroup.add(new THREE.Mesh(faceGeo, faceMat));
    bodyGroup.add(headGroup);

    // Soft-edged R6 Arms + wrist/shoulder pegs
    const armGeo = makeBevelBlock(0.47, 0.98, 0.47, 0.03);
    const armLPivot = new THREE.Group();
    armLPivot.name = 'roblox_arm_l';
    armLPivot.position.set(-0.77, 1.92, 0);
    const armLMesh = shadow(new THREE.Mesh(armGeo, yellowMat));
    armLMesh.position.y = -0.44;
    armLPivot.add(armLMesh);
    bodyGroup.add(armLPivot);
    rig.limbs.push(armLPivot);

    const armRPivot = new THREE.Group();
    armRPivot.name = 'roblox_arm_r';
    armRPivot.position.set(0.77, 1.92, 0);
    const armRMesh = shadow(new THREE.Mesh(armGeo, yellowMat));
    armRMesh.position.y = -0.44;
    armRPivot.add(armRMesh);

    // Detailed Bazoka Blok aligned along armRPivot local -Y -> forward -Z
    const bazooka = new THREE.Group();
    bazooka.name = 'roblox_bazooka';
    bazooka.position.set(0.02, -0.42, -0.34);

    const tube = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.08, 18), oliveMat));
    bazooka.add(tube);
    const frontCollar = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.22, 18), gunMetal));
    frontCollar.position.set(0, -0.96, 0);
    bazooka.add(frontCollar);
    const hazardBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.195, 0.195, 0.16, 18),
      mat('#f59e0b', 0.34, 0.2),
    );
    hazardBand.position.set(0, -0.66, 0);
    bazooka.add(hazardBand);

    // Ribbed grip & cooling collar rings
    for (const ry of [0.18, 0.44, 0.72]) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.186, 0.018, 6, 16), gunMetal);
      rib.rotation.x = Math.PI / 2;
      rib.position.set(0, ry, 0);
      bazooka.add(rib);
    }

    const midBand = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.24, 16), gunMetal));
    midBand.position.set(0, -0.22, 0);
    bazooka.add(midBand);
    const gripRear = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.34), gunMetal));
    gripRear.position.set(0, -0.22, 0.2);
    bazooka.add(gripRear);
    const gripFront = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.15, 0.28), gunMetal));
    gripFront.position.set(0, -0.58, 0.2);
    bazooka.add(gripFront);

    // Flared RPG exhaust blast cone
    const rearCone = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.31, 0.38, 18), gunMetal));
    rearCone.position.set(0, 1.18, 0);
    bazooka.add(rearCone);

    // Reflex optic sight rail
    const sightBase = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.38, 0.16), gunMetal));
    sightBase.position.set(-0.08, -0.35, -0.22);
    bazooka.add(sightBase);
    const sightLens = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.08, 0.1),
      mat('#ef4444', 0.2, 0.1, { emissive: new THREE.Color('#ef4444'), emissiveIntensity: 1.4 }),
    );
    sightLens.position.set(-0.08, -0.52, -0.25);
    bazooka.add(sightLens);

    // Finned rocket warhead peeking boldly out front muzzle
    const warheadShaft = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.32, 14), mat('#cbd5e1', 0.22, 0.82)));
    warheadShaft.position.set(0, -1.16, 0);
    bazooka.add(warheadShaft);
    const warheadTip = shadow(
      new THREE.Mesh(
        new THREE.ConeGeometry(0.185, 0.44, 16),
        mat('#dc2626', 0.24, 0.2, { emissive: new THREE.Color('#f97316'), emissiveIntensity: 0.9 }),
      ),
    );
    warheadTip.rotation.x = Math.PI;
    warheadTip.position.set(0, -1.46, 0);
    bazooka.add(warheadTip);
    for (let f = 0; f < 4; f++) {
      const a = (f / 4) * Math.PI * 2;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.14), gunMetal);
      fin.position.set(Math.cos(a) * 0.14, -1.16, Math.sin(a) * 0.14);
      fin.rotation.y = -a;
      bazooka.add(fin);
    }

    armRPivot.add(bazooka);
    armRPivot.rotation.x = 1.46;
    bodyGroup.add(armRPivot);
    rig.limbs.push(armRPivot);
  },
};

export default objectPlugin;
