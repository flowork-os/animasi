import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import {
  getConcreteTexture,
  getRoofShingleTexture,
  getWarmWindowTexture,
  getWoodPlankTexture,
} from '../../../engine/environmentParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 22,
  id: 'house',
  name: 'Rumah Minimalis',
  category: 'dekorasi',
  interaction: 'static',
  defaultColor: '#d6c7b2',
  defaultScale: 1,
  halfExtents: { x: 3.8, y: 2.8, z: 3.2 },
  mass: 50000,
  maxSpeed: 0,
  tags: ['bangunan', 'rumah', 'kota'],
  description: 'Rumah modern beratap genteng dengan teras kayu, panel surya, cerobong, dan jendela hangat.',
  build3D({ rig, bodyGroup, paintMat, darkSteel }) {
    const concreteMat = mat('#94a3b8', 0.9, 0.04, { map: getConcreteTexture('#94a3b8', 2, 1) });
    const trimWhite = mat('#f8fafc', 0.55, 0.05);
    const woodDeckMat = mat('#8c5a32', 0.85, 0.02, { map: getWoodPlankTexture('#8c5a32', '#4a2b14', false) });
    const roofMat = mat('#7c2d12', 0.82, 0.08, { map: getRoofShingleTexture('#8c381a', '#431407') });
    const doorMat = mat('#451a03', 0.72, 0.08);
    const brassMat = mat('#fbbf24', 0.25, 0.85);
    const winTex = getWarmWindowTexture();
    const clearGlassMat = new THREE.MeshPhysicalMaterial({
      color: '#d8eefc', roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.26, depthWrite: false,
    });
    const recessMat = mat('#1e2430', 0.9, 0.05);
    const glowWinMat = mat('#fde68a', 0.22, 0.08, {
      map: winTex,
      transparent: true,
      opacity: 0.24,
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0.18,
      depthWrite: false,
    });

    // Raised concrete plinth foundation
    const foundation = shadow(new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.34, 5.4), concreteMat), true, true);
    foundation.position.set(0, 0.17, -0.25);
    bodyGroup.add(foundation);

    // Subtle foundation vent grilles along sides
    for (const sx of [-2.4, 2.4]) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.16, 0.06), darkSteel);
      vent.position.set(sx, 0.18, 2.47);
      bodyGroup.add(vent);
    }

    // Main stucco walls
    const wall = shadow(new THREE.Mesh(new THREE.BoxGeometry(6.95, 3.25, 5.15), paintMat), true, true);
    wall.position.set(0, 1.96, -0.25);
    bodyGroup.add(wall);

    // Horizontal architectural wood accent band & corner quoins
    const cornerTrimMat = mat('#e2e8f0', 0.65, 0.04);
    for (const sx of [-3.46, 3.46]) {
      for (const sz of [-2.82, 2.32]) {
        const corner = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.28, 0.18), cornerTrimMat));
        corner.position.set(sx, 1.96, sz);
        bodyGroup.add(corner);
      }
    }

    // Recessed front timber porch deck + step
    const porch = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.28, 1.05), woodDeckMat), true, true);
    porch.position.set(0, 0.14, 2.8);
    bodyGroup.add(porch);
    const step = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.14, 0.38), concreteMat), true, true);
    step.position.set(0, 0.07, 3.46);
    bodyGroup.add(step);

    // Porch canopy roof & twin timber columns
    const canopy = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.16, 1.1), darkSteel));
    canopy.position.set(0, 2.66, 2.75);
    canopy.rotation.x = 0.08;
    bodyGroup.add(canopy);
    for (const sx of [-1.26, 1.26]) {
      const post = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.36, 0.16), woodDeckMat));
      post.position.set(sx, 1.46, 3.16);
      bodyGroup.add(post);
      const postBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.24), concreteMat);
      postBase.position.set(sx, 0.36, 3.16);
      bodyGroup.add(postBase);
    }

    // Paneled front door with white casing, sidelight & brass handle
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.36, 2.22, 0.1), trimWhite);
    doorFrame.position.set(0, 1.44, 2.33);
    bodyGroup.add(doorFrame);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.12, 2.08, 0.14), doorMat);
    door.position.set(0, 1.38, 2.35);
    bodyGroup.add(door);
    const doorPane = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.16), clearGlassMat);
    doorPane.position.set(0, 1.85, 2.36);
    bodyGroup.add(doorPane);
    rig.lampBulbMeshes.push(doorPane);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), brassMat);
    knob.position.set(0.38, 1.26, 2.46);
    bodyGroup.add(knob);

    // Warm exterior porch sconce lamp
    const sconce = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.24, 0.14),
      mat('#fef3c7', 0.2, 0.1, { emissive: new THREE.Color('#fbbf24'), emissiveIntensity: 0.4 }),
    );
    sconce.position.set(-0.88, 1.98, 2.42);
    bodyGroup.add(sconce);
    rig.lampBulbMeshes.push(sconce);

    // Framed multi-pane transparent glass windows with real mullions & recessed depth
    const addWindow = (x: number, y: number, z: number, rotY: number, w = 1.24, h = 1.06) => {
      const grp = new THREE.Group();
      grp.position.set(x, y, z);
      grp.rotation.y = rotY;
      const t = 0.08;
      const fTop = new THREE.Mesh(new THREE.BoxGeometry(w + t * 2, t, 0.12), trimWhite); fTop.position.set(0, h / 2 + t / 2, 0.02);
      const fBot = new THREE.Mesh(new THREE.BoxGeometry(w + t * 2, t, 0.12), trimWhite); fBot.position.set(0, -h / 2 - t / 2, 0.02);
      const fL = new THREE.Mesh(new THREE.BoxGeometry(t, h, 0.12), trimWhite); fL.position.set(-w / 2 - t / 2, 0, 0.02);
      const fR = new THREE.Mesh(new THREE.BoxGeometry(t, h, 0.12), trimWhite); fR.position.set(w / 2 + t / 2, 0, 0.02);
      const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.04, h, 0.08), trimWhite); mullV.position.set(0, 0, 0.03);
      const mullH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, 0.08), trimWhite); mullH.position.set(0, 0, 0.03);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.28, 0.1, 0.22), concreteMat); sill.position.set(0, -h / 2 - 0.08, 0.06);
      const interiorBack = new THREE.Mesh(new THREE.PlaneGeometry(w, h), recessMat); interiorBack.position.set(0, 0, -0.02);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glowWinMat.clone()); glass.position.set(0, 0, 0.04);
      grp.add(fTop, fBot, fL, fR, mullV, mullH, sill, interiorBack, glass);
      rig.lampBulbMeshes.push(glass);
      bodyGroup.add(grp);
    };

    // Front windows
    addWindow(-2.22, 2.02, 2.34, 0);
    addWindow(2.22, 2.02, 2.34, 0);
    // Side windows
    addWindow(3.49, 2.02, -0.25, Math.PI / 2, 1.5, 1.08);
    addWindow(-3.49, 2.02, -0.25, -Math.PI / 2, 1.5, 1.08);
    // Rear windows
    addWindow(-1.85, 2.02, -2.84, Math.PI, 1.35, 1.05);
    addWindow(1.85, 2.02, -2.84, Math.PI, 1.35, 1.05);

    // Small manicured shrub planters flanking the front porch
    const shrubMat = mat('#2f6f3e', 0.9, 0.0);
    for (const sx of [-2.22, 2.22]) {
      const box = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.34, 0.44), concreteMat), true, true);
      box.position.set(sx, 0.17, 2.58);
      bodyGroup.add(box);
      for (const ox of [-0.3, 0.02, 0.32]) {
        const bush = shadow(new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 1), shrubMat));
        bush.position.set(sx + ox, 0.42, 2.58);
        bush.scale.set(1, 0.85, 0.9);
        bodyGroup.add(bush);
      }
    }

    // Wide overhanging fascia trim & gutter ring
    const fascia = shadow(new THREE.Mesh(new THREE.BoxGeometry(7.75, 0.2, 5.95), trimWhite));
    fascia.position.set(0, 3.58, -0.25);
    bodyGroup.add(fascia);

    // Shingled hipped roof (rectangular pyramid scaled accurately)
    const roofGeo = new THREE.ConeGeometry(1, 1.95, 4);
    roofGeo.rotateY(Math.PI / 4);
    const roof = shadow(new THREE.Mesh(roofGeo, roofMat), true, true);
    roof.scale.set(5.55, 1.0, 4.35);
    roof.position.set(0, 4.62, -0.25);
    bodyGroup.add(roof);

    // Metal roof ridge cap
    const ridgeCap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.22), darkSteel);
    ridgeCap.position.set(0, 5.56, -0.25);
    bodyGroup.add(ridgeCap);

    // Stone chimney stack with cap
    const chimney = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.65, 0.68), concreteMat));
    chimney.position.set(-1.95, 4.9, -1.05);
    bodyGroup.add(chimney);
    const chimCap = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, 0.84), darkSteel);
    chimCap.position.set(-1.95, 5.76, -1.05);
    bodyGroup.add(chimCap);

    // Modern rooftop solar panel array on front roof pitch
    const solarMat = mat('#172554', 0.22, 0.65, {
      emissive: new THREE.Color('#0f172a'),
      emissiveIntensity: 0.1,
    });
    const solarFrame = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 1.25), darkSteel));
    solarFrame.position.set(1.05, 5.02, 0.72);
    solarFrame.rotation.x = 0.566;
    bodyGroup.add(solarFrame);
    const solarGlass = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.04, 1.12), solarMat);
    solarGlass.position.set(0, 0.05, 0);
    solarFrame.add(solarGlass);
  },
};

export default objectPlugin;
