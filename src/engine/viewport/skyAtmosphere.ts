import * as THREE from 'three';

function createGlowPointTexture(): THREE.CanvasTexture {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.28, 'rgba(255,255,255,0.85)');
  g.addColorStop(0.6, 'rgba(255,255,255,0.22)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function createSkyAtmosphere(scene: THREE.Scene) {
  const cloudDeckGroup = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#ffffff', roughness: 0.95, metalness: 0, transparent: true, opacity: 0.9,
  });
  const cloudPuffGeo = new THREE.SphereGeometry(1, 10, 8);
  for (let i = 0; i < 24; i++) {
    const cluster = new THREE.Group();
    const ang = (i / 24) * Math.PI * 2;
    const rad = 52 + (i % 4) * 26;
    cluster.position.set(Math.cos(ang) * rad, -2.5 + (i % 5) * 4.5, Math.sin(ang) * rad);
    cluster.userData.baseX = cluster.position.x;
    cluster.userData.baseZ = cluster.position.z;
    cluster.userData.speed = 0.8 + (i % 3) * 0.5;
    for (let p = 0; p < 3; p++) {
      const puff = new THREE.Mesh(cloudPuffGeo, cloudMat);
      puff.scale.set(6.5 + p * 1.4, 2.5 + (p === 1 ? 1.2 : 0), 4.8 + p * 0.9);
      puff.position.set((p - 1) * 5.2, p === 1 ? 1.1 : 0, (p % 2) * 1.5);
      cluster.add(puff);
    }
    cloudDeckGroup.add(cluster);
  }
  cloudDeckGroup.visible = false;
  scene.add(cloudDeckGroup);

  const glowPointTex = createGlowPointTexture();

  const nightSkyGroup = new THREE.Group();
  nightSkyGroup.visible = false;
  const starCount = 520;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = (i * 2.399963) % (Math.PI * 2);
    const phi = Math.acos(0.06 + ((i * 0.618034) % 1) * 0.92);
    const sr = 215 + (i % 5) * 14;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * sr;
    starPos[i * 3 + 1] = Math.cos(phi) * sr;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * sr;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: '#e0f2fe', size: 3.1, map: glowPointTex, alphaTest: 0.02,
    sizeAttenuation: true, transparent: true, opacity: 0.92, depthWrite: false,
    blending: THREE.AdditiveBlending, fog: false,
  });
  const starPoints = new THREE.Points(starGeo, starMat);
  nightSkyGroup.add(starPoints);

  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(8.5, 20, 16),
    new THREE.MeshBasicMaterial({ color: '#fef9c3', fog: false }),
  );
  moonMesh.position.set(-56, 54, -172);
  nightSkyGroup.add(moonMesh);

  const moonHalo = new THREE.Mesh(
    new THREE.SphereGeometry(16.5, 16, 12),
    new THREE.MeshBasicMaterial({
      color: '#bae6fd', transparent: true, opacity: 0.18, depthWrite: false,
      blending: THREE.AdditiveBlending, fog: false,
    }),
  );
  moonHalo.position.copy(moonMesh.position);
  nightSkyGroup.add(moonHalo);
  scene.add(nightSkyGroup);

  const auroraGroup = new THREE.Group();
  auroraGroup.visible = false;
  const auroraColors = ['#34d399', '#22d3ee', '#a78bfa'];
  const auroraMats: THREE.MeshBasicMaterial[] = [];
  for (let i = 0; i < 3; i++) {
    const curvePts: THREE.Vector3[] = [];
    for (let s = 0; s <= 12; s++) {
      const u = s / 12;
      curvePts.push(new THREE.Vector3(
        (u - 0.5) * 260,
        30 + i * 9 + Math.sin(u * Math.PI * 2 + i * 1.1) * 7.5,
        -125 - i * 16 + Math.cos(u * Math.PI * 2.5 + i) * 18,
      ));
    }
    const tubeGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePts), 40, 5.2 - i * 0.65, 6, false);
    const aMat = new THREE.MeshBasicMaterial({
      color: auroraColors[i], transparent: true, opacity: 0.34, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    });
    auroraMats.push(aMat);
    const band = new THREE.Mesh(tubeGeo, aMat);
    band.scale.set(1, 2.1, 0.38);
    band.userData.baseY = band.position.y;
    auroraGroup.add(band);
  }
  scene.add(auroraGroup);

  const fireflyCount = 130;
  const fireflyBase = new Float32Array(fireflyCount * 3);
  const fireflyPos = new Float32Array(fireflyCount * 3);
  for (let i = 0; i < fireflyCount; i++) {
    const fx = Math.sin(i * 12.9898) * 58;
    const fy = 0.8 + ((i * 0.371) % 1) * 9.5;
    const fz = Math.cos(i * 78.233) * 58;
    fireflyBase[i * 3] = fx; fireflyBase[i * 3 + 1] = fy; fireflyBase[i * 3 + 2] = fz;
    fireflyPos[i * 3] = fx; fireflyPos[i * 3 + 1] = fy; fireflyPos[i * 3 + 2] = fz;
  }
  const fireflyGeo = new THREE.BufferGeometry();
  fireflyGeo.setAttribute('position', new THREE.BufferAttribute(fireflyPos, 3));
  const fireflyMat = new THREE.PointsMaterial({
    color: '#fde047', size: 1.35, map: glowPointTex, alphaTest: 0.02,
    sizeAttenuation: true, transparent: true, opacity: 0.92, depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const fireflyPoints = new THREE.Points(fireflyGeo, fireflyMat);
  fireflyPoints.visible = false;
  fireflyPoints.frustumCulled = false;
  scene.add(fireflyPoints);

  return {
    cloudDeckGroup, cloudMat, glowPointTex, nightSkyGroup, starPoints, starMat, moonMesh, moonHalo,
    auroraGroup, auroraMats, fireflyCount, fireflyBase, fireflyPos, fireflyGeo, fireflyMat, fireflyPoints,
  };
}
