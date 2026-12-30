import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import { buildProfileExtrude } from '../../../engine/realisticCarParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 53,
  id: 'monster_titan',
  name: 'Monster Raksasa',
  category: 'karakter',
  interaction: 'character',
  defaultColor: '#7f1d1d',
  defaultScale: 1.15,
  halfExtents: { x: 1.35, y: 2.35, z: 1.35 },
  mass: 480,
  maxSpeed: 13,
  tags: ['monster', 'raksasa', 'boss', 'tanduk', 'api', 'lava', 'palu', 'magma', 'tempur'],
  description:
    'Boss monster raksasa sculpted vulkanik dengan urat magma menyala, rahang mengaum bertaring lengkung, ekor berduri bersegmen, dan Palu Magma Titan (E).',
  build3D({ rig, bodyGroup, paintMat }) {
    const obsidianMat = mat('#111827', 0.42, 0.4);
    const hornMat = mat('#e7e5e4', 0.34, 0.12);
    const glowEyeMat = mat('#facc15', 0.15, 0.05, {
      emissive: new THREE.Color('#ef4444'),
      emissiveIntensity: 2.2,
    });
    const magmaMat = mat('#f97316', 0.22, 0.08, {
      emissive: new THREE.Color('#ea580c'),
      emissiveIntensity: 1.9,
    });
    const lavaCoreMat = mat('#fef08a', 0.1, 0.05, {
      emissive: new THREE.Color('#ff5500'),
      emissiveIntensity: 2.5,
    });
    const fangMat = mat('#f8fafc', 0.26, 0.05);

    // Muscular stomping legs with knee boulders & clawed obsidian feet
    [-0.58, 0.58].forEach((xOff) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(xOff, 1.65, 0);

      const thigh = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.48, 6, 12), paintMat));
      thigh.scale.set(1.06, 1, 1.08);
      thigh.position.set(0, -0.44, 0);
      legPivot.add(thigh);

      const knee = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), obsidianMat));
      knee.position.set(0, -0.84, -0.14);
      legPivot.add(knee);
      const kneeMagma = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.12), magmaMat);
      kneeMagma.position.set(0, -0.82, -0.42);
      legPivot.add(kneeMagma);

      const shin = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.72, 12), obsidianMat));
      shin.position.set(0, -1.2, 0.04);
      legPivot.add(shin);

      const foot = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.3, 1.12), obsidianMat));
      foot.position.set(0, -1.5, -0.18);
      legPivot.add(foot);

      for (const cx of [-0.26, 0, 0.26]) {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.3, 7), hornMat);
        claw.rotation.x = -Math.PI / 2;
        claw.position.set(cx, -1.56, -0.82);
        legPivot.add(claw);
      }

      bodyGroup.add(legPivot);
      rig.limbs.push(legPivot);
    });

    // Tapered hulking waist & beveled broad volcanic chest
    const waist = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.64, 0.72, 12), obsidianMat));
    waist.scale.set(1.18, 1, 0.78);
    waist.position.set(0, 1.88, 0);
    bodyGroup.add(waist);

    const chestGeo = buildProfileExtrude(
      [
        [-0.64, 2.08],
        [0.64, 2.08],
        [0.86, 2.86],
        [0.62, 3.68],
        [-0.62, 3.68],
      ],
      2.28,
      0.16,
      0.08,
      3,
    );
    const chest = shadow(new THREE.Mesh(chestGeo, paintMat));
    bodyGroup.add(chest);

    // Glowing magma chest core & glowing lava vein ribs
    const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.08, 8, 14), obsidianMat);
    coreRing.position.set(0, 2.9, -0.82);
    bodyGroup.add(coreRing);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), lavaCoreMat);
    core.scale.set(1.1, 0.9, 0.45);
    core.position.set(0, 2.9, -0.84);
    bodyGroup.add(core);
    for (const s of [-1, 1]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.09, 0.1), magmaMat);
      rib.position.set(s * 0.64, 2.58, -0.78);
      rib.rotation.z = s * 0.25;
      bodyGroup.add(rib);
    }

    // Armored boulder shoulder pauldrons + glowing vents + huge curved spikes
    for (const s of [-1, 1]) {
      const shoulder = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 10), obsidianMat));
      shoulder.scale.set(1.12, 0.78, 1.12);
      shoulder.position.set(s * 1.44, 3.45, 0);
      shoulder.rotation.z = s * -0.18;
      bodyGroup.add(shoulder);

      const sVent = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.18, 10), lavaCoreMat);
      sVent.position.set(s * 1.46, 3.74, 0);
      bodyGroup.add(sVent);

      const sSpike = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.84, 8), hornMat));
      sSpike.position.set(s * 1.72, 4.05, 0);
      sSpike.rotation.z = s * -0.46;
      bodyGroup.add(sSpike);
    }

    // Jagged glowing volcanic dorsal spine crystals
    [3.42, 2.92, 2.42, 1.98].forEach((sy, idx) => {
      const sp = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.2 - idx * 0.02, 0.8 - idx * 0.08, 7), magmaMat));
      sp.rotation.x = Math.PI * 0.36;
      sp.position.set(0, sy, 0.94 + idx * 0.04);
      bodyGroup.add(sp);
    });

    // Multi-segment tapered spiked tail (+Z)
    const tail1 = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.95, 10), paintMat));
    tail1.rotation.x = Math.PI / 2 + 0.24;
    tail1.position.set(0, 1.72, 0.95);
    bodyGroup.add(tail1);
    const tail2 = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.85, 10), obsidianMat));
    tail2.rotation.x = Math.PI / 2 + 0.14;
    tail2.position.set(0, 1.56, 1.72);
    bodyGroup.add(tail2);
    const tailTip = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.85, 8), magmaMat));
    tailTip.rotation.x = Math.PI * 0.44;
    tailTip.position.set(0, 1.48, 2.42);
    bodyGroup.add(tailTip);

    // Towering sculpted horned head facing -Z
    const head = new THREE.Group();
    head.position.set(0, 4.0, -0.34);

    const skull = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.68, 16, 14), paintMat));
    skull.scale.set(1.04, 0.92, 1.02);
    head.add(skull);

    const brow = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.26, 0.56), obsidianMat));
    brow.position.set(0, 0.28, -0.46);
    head.add(brow);

    for (const ex of [-0.34, 0.34]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.15, 0.12), glowEyeMat);
      eye.position.set(ex, 0.08, -0.66);
      eye.rotation.z = ex < 0 ? -0.24 : 0.24;
      head.add(eye);
    }

    const mouthGlow = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.26, 0.24), lavaCoreMat);
    mouthGlow.position.set(0, -0.26, -0.52);
    head.add(mouthGlow);
    const jaw = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.28, 0.94), obsidianMat));
    jaw.position.set(0, -0.5, -0.24);
    jaw.rotation.x = 0.1;
    head.add(jaw);

    for (const fx of [-0.36, -0.12, 0.12, 0.36]) {
      const upFang = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.22, 7), fangMat);
      upFang.rotation.x = Math.PI;
      upFang.position.set(fx, -0.18, -0.64);
      head.add(upFang);
    }
    for (const fx of [-0.34, 0.34]) {
      const loFang = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 7), fangMat);
      loFang.position.set(fx, -0.34, -0.68);
      head.add(loFang);
    }

    // Swept giant curved horns
    for (const s of [-1, 1]) {
      const hornBase = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.23, 0.68, 10), hornMat));
      hornBase.position.set(s * 0.66, 0.52, 0.04);
      hornBase.rotation.z = s * -0.58;
      hornBase.rotation.x = 0.28;
      head.add(hornBase);
      const hornTip = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.92, 10), hornMat));
      hornTip.position.set(s * 1.04, 1.02, -0.05);
      hornTip.rotation.z = s * -0.22;
      hornTip.rotation.x = -0.36;
      head.add(hornTip);
    }
    bodyGroup.add(head);

    // Massive muscular arms + colossal PALU MAGMA TITAN in right hand
    [-1.62, 1.62].forEach((ax, idx) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(ax, 3.22, 0);

      const upper = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.65, 6, 12), paintMat));
      upper.position.set(0, -0.54, 0);
      armPivot.add(upper);

      const forearm = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 1.08, 12), obsidianMat));
      forearm.position.set(0, -1.56, -0.14);
      armPivot.add(forearm);

      const fistBand = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.075, 6, 12), magmaMat);
      fistBand.rotation.x = Math.PI / 2;
      fistBand.position.set(0, -1.24, -0.14);
      armPivot.add(fistBand);

      for (const cz of [-0.28, 0, 0.28]) {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.38, 7), hornMat);
        claw.rotation.x = Math.PI;
        claw.position.set(0, -2.26, -0.22 + cz);
        armPivot.add(claw);
      }

      if (idx === 1) {
        const magmaHammer = new THREE.Group();
        magmaHammer.name = 'monster_magma_hammer';
        magmaHammer.position.set(0.52, -1.68, -0.42);
        magmaHammer.rotation.set(Math.PI * 0.34, 0, -0.42);

        const shaft = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.15, 3.3, 10), obsidianMat));
        shaft.position.set(0, -1.0, 0);
        magmaHammer.add(shaft);
        const pommel = shadow(new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), magmaMat));
        pommel.position.set(0, 0.62, 0);
        magmaHammer.add(pommel);

        const headBlock = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.18, 1.24), obsidianMat));
        headBlock.position.set(0, -2.52, 0);
        magmaHammer.add(headBlock);
        const lavaBand = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.38, 1.32), lavaCoreMat);
        lavaBand.position.set(0, -2.52, 0);
        magmaHammer.add(lavaBand);
        for (const sx of [-1, 1]) {
          const lavaFace = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.8, 0.88), magmaMat);
          lavaFace.position.set(sx * 0.92, -2.52, 0);
          magmaHammer.add(lavaFace);
          const hSpike = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.72, 7), lavaCoreMat));
          hSpike.rotation.z = sx * -Math.PI / 2;
          hSpike.position.set(sx * 1.28, -2.52, 0);
          magmaHammer.add(hSpike);
        }
        armPivot.add(magmaHammer);
      }

      bodyGroup.add(armPivot);
      rig.limbs.push(armPivot);
    });
  },
};

export default objectPlugin;
