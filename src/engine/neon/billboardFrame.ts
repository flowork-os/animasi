import * as THREE from 'three';

const BOARD_W = 16.5;
const BOARD_H = 4.6;
const POLE_H = 5.4;

export interface BillboardFrameResult {
  group: THREE.Group;
  glowMat: THREE.MeshBasicMaterial;
  coreMat: THREE.MeshBasicMaterial;
  haloMat: THREE.MeshBasicMaterial;
  frontVeilMat: THREE.MeshBasicMaterial;
  cornerMat: THREE.MeshBasicMaterial;
  pointLightFront: THREE.PointLight;
}

export function buildBillboardFrame(
  texture: THREE.CanvasTexture,
  haloTexture: THREE.CanvasTexture,
  rimColor: string,
): BillboardFrameResult {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.75, roughness: 0.35 });
  const baseMat = new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.4, roughness: 0.7 });
  const poleOffsetX = BOARD_W * 0.34;
  for (const sx of [-poleOffsetX, poleOffsetX]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, POLE_H + 2.2, 10), poleMat);
    pole.position.set(sx, (POLE_H - 1.8) * 0.5 + 0.6, 0);
    pole.castShadow = true;
    group.add(pole);
    const footing = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.68, 0.75, 10), baseMat);
    footing.position.set(sx, 0.15, 0);
    group.add(footing);
  }
  const truss = new THREE.Mesh(new THREE.BoxGeometry(BOARD_W * 0.78, 0.32, 0.38), poleMat);
  truss.position.set(0, POLE_H + BOARD_H * 0.25, 0);
  group.add(truss);

  const boardCenterY = POLE_H + BOARD_H * 0.5 - 0.15;
  const casing = new THREE.Mesh(
    new THREE.BoxGeometry(BOARD_W + 0.42, BOARD_H + 0.42, 0.46),
    new THREE.MeshStandardMaterial({ color: '#090d16', metalness: 0.65, roughness: 0.28 }),
  );
  casing.position.set(0, boardCenterY, 0);
  group.add(casing);

  const faceMat = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
  const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_W, BOARD_H), faceMat);
  frontFace.position.set(0, boardCenterY, 0.26);
  const backFace = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_W, BOARD_H), faceMat);
  backFace.position.set(0, boardCenterY, -0.26);
  backFace.rotation.y = Math.PI;
  group.add(frontFace, backFace);

  const haloMat = new THREE.MeshBasicMaterial({
    map: haloTexture, color: new THREE.Color(rimColor), transparent: true, opacity: 0.85,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
  });
  const frontHalo = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_W + 7.6, BOARD_H + 5.8), haloMat);
  frontHalo.position.set(0, boardCenterY, 0.24);
  const backHalo = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_W + 7.6, BOARD_H + 5.8), haloMat);
  backHalo.position.set(0, boardCenterY, -0.24);
  group.add(frontHalo, backHalo);

  const frontVeilMat = new THREE.MeshBasicMaterial({
    map: haloTexture, color: new THREE.Color(rimColor), transparent: true, opacity: 0.16,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
  });
  const frontVeil = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_W + 3.2, BOARD_H + 2.6), frontVeilMat);
  frontVeil.position.set(0, boardCenterY, 0.34);
  const backVeil = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_W + 3.2, BOARD_H + 2.6), frontVeilMat);
  backVeil.position.set(0, boardCenterY, -0.34);
  group.add(frontVeil, backVeil);

  const glowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(rimColor), transparent: true, opacity: 0.96, toneMapped: false });
  const coreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff'), transparent: true, opacity: 0.95, toneMapped: false });
  const addFrameBars = (thick: number, depth: number, pad: number, matRef: THREE.MeshBasicMaterial) => {
    const top = new THREE.Mesh(new THREE.BoxGeometry(BOARD_W + pad, thick, depth), matRef);
    top.position.set(0, boardCenterY + BOARD_H * 0.5 + 0.28, 0);
    const bot = new THREE.Mesh(new THREE.BoxGeometry(BOARD_W + pad, thick, depth), matRef);
    bot.position.set(0, boardCenterY - BOARD_H * 0.5 - 0.28, 0);
    const left = new THREE.Mesh(new THREE.BoxGeometry(thick, BOARD_H + pad, depth), matRef);
    left.position.set(-(BOARD_W * 0.5 + 0.28), boardCenterY, 0);
    const right = new THREE.Mesh(new THREE.BoxGeometry(thick, BOARD_H + pad, depth), matRef);
    right.position.set(BOARD_W * 0.5 + 0.28, boardCenterY, 0);
    group.add(top, bot, left, right);
  };
  addFrameBars(0.28, 0.68, 0.88, glowMat);
  addFrameBars(0.1, 0.74, 0.72, coreMat);

  const cornerMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(rimColor), transparent: true, opacity: 1, toneMapped: false });
  const cornerGeo = new THREE.SphereGeometry(0.28, 12, 10);
  const cxOff = BOARD_W * 0.5 + 0.34;
  const cyOff = BOARD_H * 0.5 + 0.34;
  for (const [cx, cy] of [[-cxOff, cyOff], [cxOff, cyOff], [-cxOff, -cyOff], [cxOff, -cyOff]]) {
    const bulb = new THREE.Mesh(cornerGeo, cornerMat);
    bulb.position.set(cx, boardCenterY + cy, 0);
    group.add(bulb);
  }
  const pointLightFront = new THREE.PointLight(rimColor, 14, 30, 1.4);
  pointLightFront.position.set(0, boardCenterY, 2.4);
  group.add(pointLightFront);

  return { group, glowMat, coreMat, haloMat, frontVeilMat, cornerMat, pointLightFront };
}
