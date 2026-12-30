import * as THREE from 'three';

export function createMascotAndFireworks(
  scene: THREE.Scene,
  deps: { onPlayFireworkBurst: () => void; isShortAspect: () => boolean },
) {
  const riderGroup = new THREE.Group();
  const riderTorso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.42, 0.58, 6, 12),
    new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.4 }),
  );
  riderTorso.position.y = 0.65;
  const riderHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 14, 12),
    new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.45 }),
  );
  riderHead.position.y = 1.48;
  const rEyeMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
  const rEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), rEyeMat);
  rEyeL.position.set(-0.13, 1.52, 0.34);
  const rEyeR = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), rEyeMat);
  rEyeR.position.set(0.13, 1.52, 0.34);

  const partyHatGroup = new THREE.Group();
  const hatCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.72, 12),
    new THREE.MeshStandardMaterial({
      color: '#ec4899', roughness: 0.35, emissive: new THREE.Color('#ec4899'), emissiveIntensity: 0.25,
    }),
  );
  hatCone.position.y = 2.02;
  const hatPom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: '#fde047' }));
  hatPom.position.y = 2.42;
  partyHatGroup.add(hatCone, hatPom);
  partyHatGroup.visible = false;

  const armGeo = new THREE.CapsuleGeometry(0.14, 0.56, 4, 8);
  const armMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.4 });
  const handMat = new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.45 });

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.54, 1.0, 0);
  const leftArmMesh = new THREE.Mesh(armGeo, armMat); leftArmMesh.position.y = 0.28;
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), handMat); leftHand.position.y = 0.62;
  leftArmPivot.add(leftArmMesh, leftHand);
  leftArmPivot.rotation.z = 0.55;

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.54, 1.0, 0);
  const rightArmMesh = new THREE.Mesh(armGeo, armMat); rightArmMesh.position.y = 0.28;
  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), handMat); rightHand.position.y = 0.62;
  rightArmPivot.add(rightArmMesh, rightHand);
  rightArmPivot.rotation.z = -0.55;

  riderGroup.add(riderTorso, riderHead, rEyeL, rEyeR, partyHatGroup, leftArmPivot, rightArmPivot);
  riderGroup.scale.setScalar(1.25);
  riderGroup.visible = false;
  scene.add(riderGroup);

  const FW_COUNT = 150;
  const fwGeo = new THREE.SphereGeometry(0.32, 6, 6);
  const fwColors = ['#fde047', '#ec4899', '#38bdf8', '#22c55e', '#a855f7', '#fb923c'];
  const fireworks: { mesh: THREE.Mesh; vel: THREE.Vector3; life: number; maxLife: number; active: boolean }[] = [];
  for (let i = 0; i < FW_COUNT; i++) {
    const fm = new THREE.Mesh(fwGeo, new THREE.MeshBasicMaterial({ color: fwColors[i % fwColors.length] }));
    fm.visible = false;
    scene.add(fm);
    fireworks.push({ mesh: fm, vel: new THREE.Vector3(), life: 0, maxLife: 1.5, active: false });
  }
  let fwCursor = 0;
  const launchFireworkBurst = (origin: THREE.Vector3, colorHex: string) => {
    for (let i = 0; i < 30; i++) {
      const p = fireworks[fwCursor % FW_COUNT];
      fwCursor++;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const spd = 8 + Math.random() * 14;
      p.vel.set(Math.sin(phi) * Math.cos(theta) * spd, Math.cos(phi) * spd + 3.5, Math.sin(phi) * Math.sin(theta) * spd);
      p.mesh.position.copy(origin);
      (p.mesh.material as THREE.MeshBasicMaterial).color.set(colorHex);
      p.mesh.scale.setScalar(1.3);
      p.mesh.visible = true;
      p.life = 0;
      p.maxLife = 1.4 + Math.random() * 0.8;
      p.active = true;
    }
    deps.onPlayFireworkBurst();
  };
  const queuedFireworks: { delay: number; origin: THREE.Vector3; color: string }[] = [];
  const triggerGrandFireworks = (center: THREE.Vector3) => {
    const offsets = deps.isShortAspect()
      ? [
          { dx: -4.2, dy: 10.5, dz: -4, col: '#fde047', delay: 0 },
          { dx: 4.2, dy: 12.2, dz: -5, col: '#ec4899', delay: 0.38 },
          { dx: 0, dy: 14.2, dz: -6, col: '#38bdf8', delay: 0.78 },
          { dx: -5.0, dy: 12.8, dz: -5, col: '#22c55e', delay: 1.18 },
          { dx: 4.8, dy: 11.4, dz: -3, col: '#a855f7', delay: 1.6 },
        ]
      : [
          { dx: -8.5, dy: 13.5, dz: -6, col: '#fde047', delay: 0 },
          { dx: 8.5, dy: 16.0, dz: -7, col: '#ec4899', delay: 0.4 },
          { dx: 0, dy: 18.0, dz: -10, col: '#38bdf8', delay: 0.8 },
          { dx: -10.5, dy: 15.0, dz: -8, col: '#22c55e', delay: 1.2 },
          { dx: 10.0, dy: 14.5, dz: -4, col: '#a855f7', delay: 1.65 },
        ];
    for (const o of offsets) {
      queuedFireworks.push({ delay: o.delay, origin: new THREE.Vector3(center.x + o.dx, center.y + o.dy, center.z + o.dz), color: o.col });
    }
  };

  return {
    riderGroup, riderHead, partyHatGroup, leftArmPivot, rightArmPivot,
    fireworks, queuedFireworks, launchFireworkBurst, triggerGrandFireworks,
  };
}
