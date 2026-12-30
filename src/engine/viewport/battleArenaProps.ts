import * as THREE from 'three';

export interface AirstrikeSlot {
  active: boolean; x: number; z: number; groundY: number; radius: number;
  startAt: number; impactAt: number; ring: THREE.Mesh; ringMat: THREE.MeshBasicMaterial; meteor: THREE.Mesh;
}

export function createBattleArenaProps(scene: THREE.Scene) {
  const heroAuraGeo = new THREE.RingGeometry(1.15, 1.85, 32);
  heroAuraGeo.rotateX(-Math.PI / 2);
  const heroAuraMat = new THREE.MeshBasicMaterial({
    color: '#22d3ee', transparent: true, opacity: 0.65, side: THREE.DoubleSide,
    depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const heroAuraRing = new THREE.Mesh(heroAuraGeo, heroAuraMat);
  heroAuraRing.visible = false;
  scene.add(heroAuraRing);

  const airDropGroup = new THREE.Group();
  const adCrateMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.55, roughness: 0.35, metalness: 0.4,
  });
  const adCrate = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.7, 2.1), adCrateMat);
  adCrate.position.y = 0.85; adCrate.castShadow = true;
  airDropGroup.add(adCrate);
  const adCross = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.35, 2.18), new THREE.MeshBasicMaterial({ color: '#facc15' }));
  adCross.position.y = 0.85;
  airDropGroup.add(adCross);

  const adCanopy = new THREE.Group();
  const canopyDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshStandardMaterial({ color: '#f97316', emissive: '#ea580c', emissiveIntensity: 0.25, side: THREE.DoubleSide, roughness: 0.5 }),
  );
  canopyDome.position.y = 4.2;
  adCanopy.add(canopyDome);
  const ropeMat = new THREE.LineBasicMaterial({ color: '#e2e8f0' });
  [[-0.95, 0.95], [0.95, 0.95], [-0.95, -0.95], [0.95, -0.95]].forEach(([rx, rz]) => {
    const rg = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(rx, 1.65, rz), new THREE.Vector3(rx * 2.3, 4.4, rz * 2.3),
    ]);
    adCanopy.add(new THREE.Line(rg, ropeMat));
  });
  airDropGroup.add(adCanopy);

  const adBeaconMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8', transparent: true, opacity: 0.72, side: THREE.DoubleSide,
    depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const adBeaconRing = new THREE.Mesh(new THREE.RingGeometry(2.0, 2.85, 28), adBeaconMat);
  adBeaconRing.rotation.x = -Math.PI / 2; adBeaconRing.position.y = 0.14;
  airDropGroup.add(adBeaconRing);
  airDropGroup.visible = false;
  scene.add(airDropGroup);

  const airstrikes: AirstrikeSlot[] = [];
  const strikeRingGeo = new THREE.RingGeometry(0.62, 1.0, 32);
  strikeRingGeo.rotateX(-Math.PI / 2);
  const meteorGeo = new THREE.IcosahedronGeometry(1.35, 1);
  for (let i = 0; i < 4; i++) {
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#ef4444', transparent: true, opacity: 0.85, side: THREE.DoubleSide,
      depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const ring = new THREE.Mesh(strikeRingGeo, ringMat);
    ring.visible = false; scene.add(ring);
    const meteor = new THREE.Mesh(
      meteorGeo,
      new THREE.MeshStandardMaterial({ color: '#fb923c', emissive: '#ef4444', emissiveIntensity: 2.2, roughness: 0.3 }),
    );
    meteor.visible = false; scene.add(meteor);
    airstrikes.push({ active: false, x: 0, z: 0, groundY: 0, radius: 6.5, startAt: 0, impactAt: 0, ring, ringMat, meteor });
  }

  const teleRingGeo = new THREE.RingGeometry(0.84, 1.0, 40); teleRingGeo.rotateX(-Math.PI / 2);
  const teleRingMat = new THREE.MeshBasicMaterial({ color: '#f43f5e', transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const teleRingMesh = new THREE.Mesh(teleRingGeo, teleRingMat); teleRingMesh.visible = false; scene.add(teleRingMesh);

  const teleFillGeo = new THREE.CircleGeometry(1.0, 36); teleFillGeo.rotateX(-Math.PI / 2);
  const teleFillMat = new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const teleFillMesh = new THREE.Mesh(teleFillGeo, teleFillMat); teleFillMesh.visible = false; scene.add(teleFillMesh);

  const teleLaneGeo = new THREE.PlaneGeometry(1, 1); teleLaneGeo.rotateX(-Math.PI / 2);
  const teleLaneMat = new THREE.MeshBasicMaterial({ color: '#f43f5e', transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const teleLaneMesh = new THREE.Mesh(teleLaneGeo, teleLaneMat); teleLaneMesh.visible = false; scene.add(teleLaneMesh);

  const derbyRingGeo = new THREE.RingGeometry(0.955, 1.0, 64); derbyRingGeo.rotateX(-Math.PI / 2);
  const derbyRingMat = new THREE.MeshBasicMaterial({ color: '#d946ef', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const derbyRingMesh = new THREE.Mesh(derbyRingGeo, derbyRingMat); derbyRingMesh.visible = false; scene.add(derbyRingMesh);

  const derbyWallMat = new THREE.MeshBasicMaterial({ color: '#e879f9', transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const derbyWallMesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 5.5, 48, 1, true), derbyWallMat); derbyWallMesh.visible = false; scene.add(derbyWallMesh);

  const kothGroup = new THREE.Group();
  const kothFloorGeo = new THREE.RingGeometry(0.78, 1.0, 48); kothFloorGeo.rotateX(-Math.PI / 2);
  const kothMat = new THREE.MeshBasicMaterial({ color: '#10b981', transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false });
  kothGroup.add(new THREE.Mesh(kothFloorGeo, kothMat));
  const kothDiscMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  kothGroup.add(new THREE.Mesh(teleFillGeo, kothDiscMat));
  const kothBeamMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const kothBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.98, 18, 32, 1, true), kothBeamMat);
  kothBeam.position.y = 9;
  kothGroup.add(kothBeam);
  kothGroup.visible = false;
  scene.add(kothGroup);

  return {
    heroAuraMat, heroAuraRing, airDropGroup, adCrate, adCrateMat, adCanopy, adBeaconRing, adBeaconMat, airstrikes,
    teleRingMesh, teleRingMat, teleFillMesh, teleFillMat, teleLaneMesh, teleLaneMat,
    derbyRingMesh, derbyRingMat, derbyWallMesh, derbyWallMat,
    kothGroup, kothMat, kothDiscMat, kothBeamMat,
  };
}
