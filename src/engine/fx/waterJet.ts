import * as THREE from 'three';

export interface WaterJetController {
  update: (origin: THREE.Vector3, target: THREE.Vector3, clockSec: number) => void;
  hide: () => void;
  dispose: () => void;
}

/**
 * Curved pressurized water cannon stream (core jet + outer mist cone) with
 * geometry caching and tapered tube cross-sections.
 */
export function createWaterJetController(
  group: THREE.Group,
  waterStreamTex: THREE.CanvasTexture,
  emitMist: (pos: THREE.Vector3, colorHex?: string, count?: number, scaleMul?: number) => void,
): WaterJetController {
  const JET_SEGS = 18;
  const jetPoints: THREE.Vector3[] = [];
  for (let i = 0; i <= JET_SEGS; i++) jetPoints.push(new THREE.Vector3());
  const jetCurve = new THREE.CatmullRomCurve3(jetPoints);

  const jetCoreMat = new THREE.MeshBasicMaterial({
    map: waterStreamTex,
    color: '#e0f2fe',
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const jetCoreMesh = new THREE.Mesh(
    new THREE.TubeGeometry(jetCurve, JET_SEGS, 0.22, 8, false),
    jetCoreMat,
  );
  jetCoreMesh.visible = false;
  jetCoreMesh.frustumCulled = false;
  group.add(jetCoreMesh);

  const jetMistMat = new THREE.MeshBasicMaterial({
    map: waterStreamTex,
    color: '#ffffff',
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
  });
  const jetMistMesh = new THREE.Mesh(
    new THREE.TubeGeometry(jetCurve, JET_SEGS, 0.42, 8, false),
    jetMistMat,
  );
  jetMistMesh.visible = false;
  jetMistMesh.frustumCulled = false;
  group.add(jetMistMesh);

  const taperTubeGeometry = (
    geo: THREE.TubeGeometry,
    segs: number,
    radialSegs: number,
    startMul: number,
    endMul: number,
  ) => {
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    const ringSize = radialSegs + 1;
    const tmp = new THREE.Vector3();
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const center = jetCurve.getPointAt(t);
      const mul = startMul + (endMul - startMul) * Math.pow(t, 0.85);
      for (let j = 0; j < ringSize; j++) {
        const idx = i * ringSize + j;
        tmp.fromBufferAttribute(pos, idx).sub(center).multiplyScalar(mul).add(center);
        pos.setXYZ(idx, tmp.x, tmp.y, tmp.z);
      }
    }
    pos.needsUpdate = true;
  };

  let lastJetKey = '';
  let lastJetMistAt = -1;

  const update = (origin: THREE.Vector3, target: THREE.Vector3, clockSec: number) => {
    waterStreamTex.offset.x = -clockSec * 5.8;
    const dist = Math.hypot(target.x - origin.x, target.z - origin.z);
    const arcHeight = Math.min(4.8, Math.max(1.2, dist * 0.28));

    const key = `${origin.x.toFixed(1)},${origin.y.toFixed(1)},${origin.z.toFixed(1)}|${target.x.toFixed(1)},${target.y.toFixed(1)},${target.z.toFixed(1)}`;
    if (key !== lastJetKey) {
      lastJetKey = key;
      for (let i = 0; i <= JET_SEGS; i++) {
        const t = i / JET_SEGS;
        jetPoints[i].set(
          origin.x + (target.x - origin.x) * t,
          origin.y + (target.y - origin.y) * t + Math.sin(t * Math.PI) * arcHeight,
          origin.z + (target.z - origin.z) * t,
        );
      }
      jetCoreMesh.geometry.dispose();
      jetMistMesh.geometry.dispose();
      const coreGeo = new THREE.TubeGeometry(jetCurve, JET_SEGS, 0.16, 8, false);
      taperTubeGeometry(coreGeo, JET_SEGS, 8, 0.58, 1.85);
      const mistGeo = new THREE.TubeGeometry(jetCurve, JET_SEGS, 0.34, 8, false);
      taperTubeGeometry(mistGeo, JET_SEGS, 8, 0.65, 2.55);
      jetCoreMesh.geometry = coreGeo;
      jetMistMesh.geometry = mistGeo;
    }

    if (clockSec - lastJetMistAt > 0.09) {
      lastJetMistAt = clockSec;
      const sampleT = 0.25 + Math.random() * 0.7;
      const pt = jetCurve.getPointAt(sampleT);
      emitMist(pt, '#e0f2fe', 1, 0.5 + sampleT * 0.65);
    }

    jetCoreMesh.visible = true;
    jetMistMesh.visible = true;
  };

  const hide = () => {
    jetCoreMesh.visible = false;
    jetMistMesh.visible = false;
  };

  const dispose = () => {
    jetCoreMesh.geometry.dispose();
    jetMistMesh.geometry.dispose();
    jetCoreMat.dispose();
    jetMistMat.dispose();
  };

  return { update, hide, dispose };
}
