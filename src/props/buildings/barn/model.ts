import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import {
  buildCenteredExtrude,
  getConcreteTexture,
  getCorrugatedMetalTexture,
  getRoofShingleTexture,
  getWarmWindowTexture,
  getWoodPlankTexture,
} from '../../../engine/environmentParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 23,
  id: 'barn',
  name: 'Gudang / Barn',
  category: 'dekorasi',
  interaction: 'static',
  defaultColor: '#991b1b',
  defaultScale: 1,
  halfExtents: { x: 4.5, y: 3.4, z: 5.5 },
  mass: 65000,
  maxSpeed: 0,
  tags: ['bangunan', 'gudang', 'ladang'],
  description: 'Gudang pertanian klasik beratap gambrel lengkap dengan cupola, pintu silang, dan silo logam.',
  build3D({ rig, bodyGroup, paintMat, darkSteel }) {
    const concreteMat = mat('#64748b', 0.92, 0.04, { map: getConcreteTexture('#788597', 2, 1) });
    const whiteTrim = mat('#f8fafc', 0.62, 0.04);
    const roofSlate = mat('#334155', 0.72, 0.25, { map: getRoofShingleTexture('#334155', '#0f172a') });
    const siloMat = mat('#94a3b8', 0.35, 0.72, { map: getCorrugatedMetalTexture('#a3b1c2') });
    const warmMat = mat('#fde68a', 0.2, 0.1, {
      map: getWarmWindowTexture(),
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0.25,
    });

    // Apply subtle vertical board-and-batten look to barn paint material via bump/roughness
    paintMat.roughness = 0.78;
    paintMat.metalness = 0.05;
    paintMat.map = getWoodPlankTexture('#ffffff', '#c0c0c0', true);
    paintMat.needsUpdate = true;

    // Concrete foundation slab
    const foundation = shadow(new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.42, 9.6), concreteMat), true, true);
    foundation.position.set(-0.55, 0.21, 0.1);
    bodyGroup.add(foundation);

    // Classic gambrel barn cross-section profile
    const barnProfile: Array<[number, number]> = [
      [-3.8, 0.4],
      [3.8, 0.4],
      [3.8, 3.6],
      [2.65, 5.55],
      [0, 6.75],
      [-2.65, 5.55],
      [-3.8, 3.6],
    ];
    const barnGeo = buildCenteredExtrude(barnProfile, 9.2, 0.06, 0.04, 1);
    const barnBody = shadow(new THREE.Mesh(barnGeo, paintMat), true, true);
    barnBody.position.set(-0.55, 0, 0.1);
    bodyGroup.add(barnBody);

    // White corner board trim strips
    for (const sx of [-3.82, 3.82]) {
      for (const sz of [-4.52, 4.72]) {
        const corner = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.25, 0.18), whiteTrim);
        corner.position.set(-0.55 + sx, 2.0, sz);
        bodyGroup.add(corner);
      }
    }

    // Thick overhanging gambrel roof shell
    const roofProfile: Array<[number, number]> = [
      [-4.22, 3.45],
      [-3.95, 3.32],
      [-2.68, 5.38],
      [0, 6.56],
      [2.68, 5.38],
      [3.95, 3.32],
      [4.22, 3.45],
      [2.82, 5.66],
      [0, 6.96],
      [-2.82, 5.66],
    ];
    const roofGeo = buildCenteredExtrude(roofProfile, 9.95, 0.04, 0.03, 1);
    const roof = shadow(new THREE.Mesh(roofGeo, roofSlate), true, true);
    roof.position.set(-0.55, 0, 0.1);
    bodyGroup.add(roof);

    // Rooftop cupola with louvered vents & golden weathervane
    const cupolaBase = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.05, 1.65), paintMat));
    cupolaBase.position.set(-0.55, 7.25, 0.1);
    bodyGroup.add(cupolaBase);
    const cupolaTrim = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.12, 1.78), whiteTrim);
    cupolaTrim.position.set(-0.55, 6.82, 0.1);
    bodyGroup.add(cupolaTrim);
    for (const sx of [-0.76, 0.76]) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, 0.9), darkSteel);
      vent.position.set(-0.55 + sx, 7.3, 0.1);
      bodyGroup.add(vent);
    }
    const cupolaRoof = shadow(new THREE.Mesh(new THREE.ConeGeometry(1.22, 0.72, 4), roofSlate));
    cupolaRoof.position.set(-0.55, 8.12, 0.1);
    cupolaRoof.rotation.y = Math.PI / 4;
    bodyGroup.add(cupolaRoof);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.85, 6), mat('#fbbf24', 0.25, 0.88));
    spire.position.set(-0.55, 8.78, 0.1);
    bodyGroup.add(spire);
    const vaneArrow = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.06, 0.04), mat('#fbbf24', 0.25, 0.88));
    vaneArrow.position.set(-0.55, 9.02, 0.1);
    bodyGroup.add(vaneArrow);

    // Double sliding barn carriage doors with X-bracing & black iron track rail
    const doorTrack = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.12, 0.18), darkSteel);
    doorTrack.position.set(-0.55, 3.22, 4.8);
    bodyGroup.add(doorTrack);

    for (const side of [-1, 1]) {
      const dGrp = new THREE.Group();
      dGrp.position.set(-0.55 + side * 0.96, 1.72, 4.74);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(1.86, 2.75, 0.14), paintMat);
      dGrp.add(panel);
      // White perimeter frame
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.16, 0.18), whiteTrim);
      top.position.y = 1.29;
      dGrp.add(top);
      const bot = top.clone();
      bot.position.y = -1.29;
      dGrp.add(bot);
      const left = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.75, 0.18), whiteTrim);
      left.position.x = -0.85;
      dGrp.add(left);
      const right = left.clone();
      right.position.x = 0.85;
      dGrp.add(right);
      // Classic X-braces
      const brace1 = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.14, 0.2), whiteTrim);
      brace1.rotation.z = 0.92;
      dGrp.add(brace1);
      const brace2 = brace1.clone();
      brace2.rotation.z = -0.92;
      dGrp.add(brace2);
      // Iron handle
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.1), darkSteel);
      handle.position.set(-side * 0.72, -0.05, 0.14);
      dGrp.add(handle);
      bodyGroup.add(dGrp);
    }

    // Hayloft shutter door & projecting hoist beam above main gate
    const loftTrim = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.48, 0.14), whiteTrim);
    loftTrim.position.set(-0.55, 4.72, 4.74);
    bodyGroup.add(loftTrim);
    const loftDoor = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.22, 0.18), darkSteel);
    loftDoor.position.set(-0.55, 4.72, 4.76);
    bodyGroup.add(loftDoor);
    const hoistBeam = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 1.45), mat('#78350f', 0.85, 0.05)));
    hoistBeam.position.set(-0.55, 6.22, 5.1);
    bodyGroup.add(hoistBeam);
    const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 10), darkSteel);
    pulley.rotation.z = Math.PI / 2;
    pulley.position.set(-0.55, 5.98, 5.65);
    bodyGroup.add(pulley);

    // Warm gooseneck barn entry lantern (registers in lampBulbMeshes for dusk/night)
    const lanternArm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 6), darkSteel);
    lanternArm.rotation.x = Math.PI / 2;
    lanternArm.position.set(-0.55, 3.68, 4.92);
    bodyGroup.add(lanternArm);
    const lanternBulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 10),
      mat('#fef3c7', 0.2, 0.1, { emissive: new THREE.Color('#fbbf24'), emissiveIntensity: 0.4 }),
    );
    lanternBulb.position.set(-0.55, 3.55, 5.12);
    bodyGroup.add(lanternBulb);
    rig.lampBulbMeshes.push(lanternBulb);

    // Side framed windows glowing subtly at night
    for (const sz of [-2.4, 0.1, 2.6]) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.12, 1.24), whiteTrim);
      f.position.set(-4.38, 2.2, sz);
      bodyGroup.add(f);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.94, 1.04), warmMat.clone());
      pane.position.set(-4.4, 2.2, sz);
      bodyGroup.add(pane);
      rig.lampBulbMeshes.push(pane);
    }

    // Corrugated steel grain silo neatly integrated within right-side footprint
    const siloX = 3.55;
    const siloZ = -2.45;
    const siloBase = shadow(new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.24, 0.45, 18), concreteMat));
    siloBase.position.set(siloX, 0.225, siloZ);
    bodyGroup.add(siloBase);
    const siloDrum = shadow(new THREE.Mesh(new THREE.CylinderGeometry(1.14, 1.14, 6.2, 20), siloMat), true, true);
    siloDrum.position.set(siloX, 3.5, siloZ);
    bodyGroup.add(siloDrum);
    for (const hy of [1.6, 3.2, 4.8, 6.3]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.035, 6, 20), darkSteel);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.set(siloX, hy, siloZ);
      bodyGroup.add(hoop);
    }
    const siloDome = shadow(new THREE.Mesh(new THREE.SphereGeometry(1.14, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#cbd5e1', 0.28, 0.78)));
    siloDome.position.set(siloX, 6.58, siloZ);
    bodyGroup.add(siloDome);
    // Silo vertical safety ladder
    for (const ox of [-0.18, 0.18]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 6.2, 0.05), darkSteel);
      rail.position.set(siloX + ox, 3.5, siloZ + 1.2);
      bodyGroup.add(rail);
    }
    for (let y = 0.8; y <= 6.2; y += 0.55) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.04), darkSteel);
      rung.position.set(siloX, y, siloZ + 1.2);
      bodyGroup.add(rung);
    }
  },
};

export default objectPlugin;
