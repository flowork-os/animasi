import * as THREE from 'three';
import { getBirthdaySafeName } from '../../sim/studioPro.ts';
import type { SceneObject } from '../../sim/types.ts';
import { buildSceneObjectRig } from '../models.ts';

export function createBirthdayCakeRig(scene: THREE.Scene, towerBaseMeta: SceneObject) {
  const birthdayGroup = new THREE.Group();
  const cakeRig = buildSceneObjectRig({
    ...towerBaseMeta, id: '__birthday_cake__', assetId: 'birthday_cake',
    name: 'Birthday Cake', color: '#f472b6',
  });
  cakeRig.root.scale.setScalar(1.35);
  birthdayGroup.add(cakeRig.root);

  const cakeLabelCanvas = document.createElement('canvas');
  cakeLabelCanvas.width = 512; cakeLabelCanvas.height = 192;
  const cakeLabelTex = new THREE.CanvasTexture(cakeLabelCanvas);
  cakeLabelTex.colorSpace = THREE.SRGBColorSpace;

  const cakeRibbonCanvas = document.createElement('canvas');
  cakeRibbonCanvas.width = 1024; cakeRibbonCanvas.height = 192;
  const cakeRibbonTex = new THREE.CanvasTexture(cakeRibbonCanvas);
  cakeRibbonTex.colorSpace = THREE.SRGBColorSpace;
  cakeRibbonTex.wrapS = THREE.RepeatWrapping;

  const redrawBirthdayCakeText = (nameRaw: string, msgRaw: string, accentHex: string) => {
    const safeName = getBirthdaySafeName(nameRaw);
    const safeMsg = (msgRaw || 'HAPPY BIRTHDAY').trim().toUpperCase().slice(0, 22);

    const ctxT = cakeLabelCanvas.getContext('2d');
    if (ctxT) {
      ctxT.clearRect(0, 0, 512, 192);
      ctxT.fillStyle = '#fffdf5';
      ctxT.beginPath(); ctxT.roundRect(10, 10, 492, 172, 28); ctxT.fill();
      ctxT.lineWidth = 12; ctxT.strokeStyle = accentHex || '#f472b6'; ctxT.stroke();
      ctxT.fillStyle = '#db2777'; ctxT.font = '800 34px sans-serif';
      ctxT.textAlign = 'center'; ctxT.textBaseline = 'middle';
      ctxT.fillText(safeMsg, 256, 62);
      ctxT.fillStyle = '#0f172a';
      ctxT.font = `900 ${safeName.length > 8 ? 62 : safeName.length > 5 ? 76 : 90}px sans-serif`;
      ctxT.fillText(safeName, 256, 126);
      cakeLabelTex.needsUpdate = true;
    }

    const ctxR = cakeRibbonCanvas.getContext('2d');
    if (ctxR) {
      ctxR.fillStyle = '#fffaf0'; ctxR.fillRect(0, 0, 1024, 192);
      ctxR.fillStyle = accentHex || '#f472b6';
      ctxR.fillRect(0, 0, 1024, 22); ctxR.fillRect(0, 170, 1024, 22);
      ctxR.textAlign = 'center'; ctxR.textBaseline = 'middle';
      for (const cx of [256, 768]) {
        ctxR.fillStyle = '#be185d'; ctxR.font = '800 34px sans-serif'; ctxR.fillText(safeMsg, cx, 64);
        ctxR.fillStyle = '#0f172a';
        ctxR.font = `900 ${safeName.length > 8 ? 58 : 74}px sans-serif`;
        ctxR.fillText(safeName, cx, 126);
      }
      cakeRibbonTex.needsUpdate = true;
    }
  };

  const cakeRibbonMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(2.96, 3.04, 1.02, 40, 1, true),
    new THREE.MeshStandardMaterial({
      map: cakeRibbonTex, roughness: 0.35, metalness: 0.04,
      emissive: new THREE.Color('#ffffff'), emissiveMap: cakeRibbonTex, emissiveIntensity: 0.14,
    }),
  );
  cakeRibbonMesh.position.y = 1.06;
  cakeRig.root.add(cakeRibbonMesh);

  const topperGroup = new THREE.Group();
  const stickGeo = new THREE.CylinderGeometry(0.06, 0.06, 2.2, 8);
  const stickMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.25, metalness: 0.6 });
  const stickL = new THREE.Mesh(stickGeo, stickMat); stickL.position.set(-1.35, 5.15, 0);
  const stickR = new THREE.Mesh(stickGeo, stickMat); stickR.position.set(1.35, 5.15, 0);
  const plaqueFrame = new THREE.Mesh(
    new THREE.BoxGeometry(3.85, 1.5, 0.16),
    new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.25, metalness: 0.55 }),
  );
  plaqueFrame.position.y = 6.2;
  const plaqueMat = new THREE.MeshBasicMaterial({ map: cakeLabelTex, transparent: true });
  const plaqueFront = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 1.38), plaqueMat);
  plaqueFront.position.set(0, 6.2, 0.09);
  const plaqueBack = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 1.38), plaqueMat);
  plaqueBack.rotation.y = Math.PI; plaqueBack.position.set(0, 6.2, -0.09);
  topperGroup.add(stickL, stickR, plaqueFrame, plaqueFront, plaqueBack);
  cakeRig.root.add(topperGroup);

  redrawBirthdayCakeText('ARKA', 'HAPPY BIRTHDAY', '#f472b6');

  const bColors = ['#ef4444', '#facc15', '#38bdf8', '#22c55e', '#a855f7', '#fb7185'];
  const partyBalloons: { mesh: THREE.Mesh; baseX: number; baseZ: number; phase: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const bx = Math.cos(ang) * 5.6;
    const bz = Math.sin(ang) * 5.6;
    const bal = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 14, 12),
      new THREE.MeshStandardMaterial({
        color: bColors[i], roughness: 0.22, metalness: 0.08,
        emissive: new THREE.Color(bColors[i]), emissiveIntensity: 0.16,
      }),
    );
    bal.scale.set(1, 1.22, 1); bal.position.set(bx, 5.5, bz);
    const str = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 4.2, 6),
      new THREE.MeshBasicMaterial({ color: '#e2e8f0' }),
    );
    str.position.y = -2.7; bal.add(str);
    birthdayGroup.add(bal);
    partyBalloons.push({ mesh: bal, baseX: bx, baseZ: bz, phase: i * 1.05 });
  }
  birthdayGroup.position.set(-10, 0, 6);
  birthdayGroup.visible = false;
  scene.add(birthdayGroup);

  return { birthdayGroup, cakeRig, topperGroup, redrawBirthdayCakeText, partyBalloons };
}
