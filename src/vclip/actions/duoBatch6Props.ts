import * as THREE from 'three';
import type { VClipAction } from '../../sim/vclip/types.ts';
import type { VClipStageAnchors } from '../../sim/vclip/pluginTypes.ts';
import { disposeObject3D } from '../disposeObject.ts';

export interface DuoBatch6PropsHost {
  update: (action: VClipAction, sitX: number, anchors: VClipStageAnchors, timeSec: number, lt: number, propColor?: string) => boolean;
  dispose: () => void;
}

function buildRowboatKit(): { group: THREE.Group; trimMat: THREE.MeshStandardMaterial; oars: THREE.Mesh[]; water: THREE.Mesh } {
  const group = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.78 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.42 });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.96), hullMat); floor.position.y = 0.08;
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.34, 0.08), hullMat); sideL.position.set(0, 0.26, 0.48);
  const sideR = sideL.clone(); sideR.position.z = -0.48;
  const stripeL = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.07, 0.095), trimMat); stripeL.position.set(0, 0.38, 0.48);
  const stripeR = stripeL.clone(); stripeR.position.z = -0.48;
  const bowLen = Math.hypot(0.62, 0.48);
  const bowAng = Math.atan2(0.48, 0.62);
  const bowL = new THREE.Mesh(new THREE.BoxGeometry(bowLen, 0.34, 0.08), hullMat);
  bowL.position.set(-1.36, 0.26, 0.24); bowL.rotation.y = -bowAng;
  const bowR = new THREE.Mesh(new THREE.BoxGeometry(bowLen, 0.34, 0.08), hullMat);
  bowR.position.set(-1.36, 0.26, -0.24); bowR.rotation.y = bowAng;
  const bowStripeL = new THREE.Mesh(new THREE.BoxGeometry(bowLen + 0.02, 0.07, 0.095), trimMat);
  bowStripeL.position.set(-1.36, 0.38, 0.24); bowStripeL.rotation.y = -bowAng;
  const bowStripeR = new THREE.Mesh(new THREE.BoxGeometry(bowLen + 0.02, 0.07, 0.095), trimMat);
  bowStripeR.position.set(-1.36, 0.38, -0.24); bowStripeR.rotation.y = bowAng;
  const bowShape = new THREE.Shape();
  bowShape.moveTo(-1.05, -0.48); bowShape.lineTo(-1.67, 0); bowShape.lineTo(-1.05, 0.48); bowShape.closePath();
  const bowFloor = new THREE.Mesh(new THREE.ExtrudeGeometry(bowShape, { depth: 0.08, bevelEnabled: false }), hullMat);
  bowFloor.rotation.x = Math.PI * 0.5; bowFloor.position.y = 0.12;
  const stemPost = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.40, 0.08), trimMat);
  stemPost.position.set(-1.67, 0.28, 0);
  const stern = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.98), hullMat); stern.position.set(1.06, 0.26, 0);
  const sternStripe = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.07, 1.0), trimMat); sternStripe.position.set(1.06, 0.38, 0);
  const seat1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.88), hullMat); seat1.position.set(-0.34, 0.28, 0);
  const seat2 = seat1.clone(); seat2.position.x = 0.42;
  const oarGeo = new THREE.BoxGeometry(0.04, 0.04, 1.15);
  const oarMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.65 });
  const oarL = new THREE.Mesh(oarGeo, oarMat); oarL.position.set(-0.18, 0.44, 0.72);
  const oarR = new THREE.Mesh(oarGeo, oarMat); oarR.position.set(-0.18, 0.44, -0.72);
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(2.15, 28),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.38, side: THREE.DoubleSide }),
  );
  water.rotation.x = -Math.PI * 0.5; water.position.y = 0.025;
  group.add(floor, sideL, sideR, stripeL, stripeR, bowL, bowR, bowStripeL, bowStripeR, bowFloor, stemPost, stern, sternStripe, seat1, seat2, oarL, oarR);
  return { group, trimMat, oars: [oarL, oarR], water };
}

function buildMemoryBox(): { group: THREE.Group; ribbonMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.18, 0.26), new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.72 }));
  const ribbonMat = new THREE.MeshStandardMaterial({ color: '#be123c', roughness: 0.45 });
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.315, 0.19, 0.04), ribbonMat);
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.19, 0.275), ribbonMat);
  group.add(box, r1, r2);
  return { group, ribbonMat };
}

/**
 * Modular Batch 6 duo-memory prop bundle: duo_rowboat, duo_return_box.
 */
export function createDuoBatch6Props(root: THREE.Group): DuoBatch6PropsHost {
  const boat = buildRowboatKit();
  const box = buildMemoryBox();
  root.add(boat.group, boat.water, box.group);

  const update = (action: VClipAction, _sitX: number, anchors: VClipStageAnchors, timeSec: number, lt: number, propColor?: string): boolean => {
    boat.group.visible = false; boat.water.visible = false; box.group.visible = false;
    const sy = anchors.sidewalkY;
    const ax = anchors.actorOrigin.x;

    if (action === 'duo_rowboat') {
      boat.trimMat.color.set(propColor || '#e11d48');
      const bob = Math.sin(timeSec * 1.4) * 0.025;
      const stroke = Math.sin(timeSec * 2.1);
      boat.group.visible = true; boat.water.visible = true;
      boat.group.position.set(ax, sy + bob, 0);
      boat.group.rotation.set(Math.sin(timeSec * 1.1) * 0.02, 0, Math.cos(timeSec * 1.3) * 0.02);
      boat.water.position.set(ax, sy + 0.025, 0);
      boat.oars[0].rotation.y = stroke * 0.42;
      boat.oars[1].rotation.y = -stroke * 0.42;
      return true;
    }
    if (action === 'duo_return_box') {
      box.ribbonMat.color.set(propColor || '#be123c');
      const pass = Math.min(1, Math.max(0, (lt - 0.35) / 1.05));
      box.group.visible = true;
      box.group.position.set(ax - 0.22, sy + 1.08 + Math.sin(pass * Math.PI) * 0.08, -0.2 + pass * 0.4);
      return true;
    }
    return false;
  };

  return { update, dispose: () => { disposeObject3D(boat.group); disposeObject3D(boat.water); disposeObject3D(box.group); } };
}
