import * as THREE from 'three';
import {
  LANE_DASH_REPEAT_M,
  ROADSIDE_POST_REPEAT_M,
  computeRepeatScrollOffset,
  computeScrollingPropZ,
  computeUvScrollOffset,
} from '../../sim/vclip/motion.ts';

const WALK_MARKER_REPEAT_M = 3.2;

export interface BuiltRealMapMotion {
  scrollingProps: { obj: THREE.Object3D; baseZ: number; halfSpan: number; speedMul?: number }[];
  dashGroup: THREE.Group | null;
  postGroup: THREE.Group | null;
  walkGroup: THREE.Group | null;
  laneTex: THREE.CanvasTexture | null;
}

/**
 * Builds repeating dashed road stripes, roadside marker posts, and (on open
 * non-road maps) stepping-stone path markers so walking/running/driving always
 * show crisp physical speed directly beneath feet and tires.
 */
export function buildRealMapMotionMarkers(
  group: THREE.Group,
  showRoadStrip: boolean,
  laneW: number,
  isDark: boolean,
): { dashGroup: THREE.Group | null; postGroup: THREE.Group | null; walkGroup: THREE.Group | null } {
  if (!showRoadStrip) {
    const walkGroup = new THREE.Group();
    walkGroup.visible = false;
    const stoneMat = new THREE.MeshStandardMaterial({ color: isDark ? '#525f73' : '#9aa3ad', roughness: 0.94 });
    const stoneGeo = new THREE.CylinderGeometry(0.24, 0.28, 0.03, 7);
    const tuftMat = new THREE.MeshStandardMaterial({ color: isDark ? '#2d473e' : '#587851', roughness: 0.96 });
    const tuftGeo = new THREE.DodecahedronGeometry(0.11, 0);
    tuftGeo.scale(1.25, 0.48, 1.15);
    for (let z = -32; z <= 32; z += WALK_MARKER_REPEAT_M) {
      const stone = new THREE.Mesh(stoneGeo, stoneMat);
      stone.position.set(1.05, 0.015, z);
      walkGroup.add(stone);
      for (const side of [-1, 1]) {
        const tuft = new THREE.Mesh(tuftGeo, tuftMat);
        tuft.position.set(1.05 + side * 1.9, 0.04, z + (side > 0 ? 1.1 : -0.8));
        walkGroup.add(tuft);
      }
    }
    group.add(walkGroup);
    return { dashGroup: null, postGroup: null, walkGroup };
  }

  const dashGroup = new THREE.Group();
  const dashMat = new THREE.MeshBasicMaterial({ color: isDark ? '#e2e8f0' : '#f8fafc', transparent: true, opacity: isDark ? 0.72 : 0.85 });
  const dashGeo = new THREE.PlaneGeometry(0.18, 2.5);
  dashGeo.rotateX(-Math.PI / 2);
  for (let z = -48; z <= 48; z += LANE_DASH_REPEAT_M) {
    const d = new THREE.Mesh(dashGeo, dashMat);
    d.position.set(-0.6, 0.025, z);
    dashGroup.add(d);
  }
  group.add(dashGroup);

  const postGroup = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.65, metalness: 0.35 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: isDark ? '#fde68a' : '#fef9c3' });
  const edgeX = Math.max(3.4, laneW * 0.5 + 0.55);
  for (let z = -48; z <= 48; z += ROADSIDE_POST_REPEAT_M) {
    for (const side of [-1, 1]) {
      const px = -0.6 + side * edgeX;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, isDark ? 3.2 : 1.15, 6), poleMat);
      pole.position.set(px, isDark ? 1.6 : 0.58, z);
      postGroup.add(pole);
      if (isDark) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), bulbMat);
        bulb.position.set(px, 3.22, z);
        postGroup.add(bulb);
      }
    }
  }
  group.add(postGroup);
  return { dashGroup, postGroup, walkGroup: null };
}

/**
 * Deterministically updates real-map prop, surface UV, & marker positions from scrollZ.
 * Guarantees preview scrub === MP4 export.
 */
export function updateRealMapMotion(motion: BuiltRealMapMotion, scrollZ: number): void {
  if (motion.dashGroup) {
    motion.dashGroup.position.z = computeRepeatScrollOffset(scrollZ, LANE_DASH_REPEAT_M);
  }
  if (motion.postGroup) {
    motion.postGroup.position.z = computeRepeatScrollOffset(scrollZ, ROADSIDE_POST_REPEAT_M);
  }
  if (motion.walkGroup) {
    motion.walkGroup.visible = scrollZ > 0.001;
    motion.walkGroup.position.z = computeRepeatScrollOffset(scrollZ, WALK_MARKER_REPEAT_M);
  }
  if (motion.laneTex) {
    motion.laneTex.offset.y = computeUvScrollOffset(scrollZ, 6.0);
  }
  if (scrollZ !== 0) {
    for (const p of motion.scrollingProps) {
      p.obj.position.z = computeScrollingPropZ(p.baseZ, scrollZ * (p.speedMul ?? 1), p.halfSpan);
    }
  } else {
    for (const p of motion.scrollingProps) {
      p.obj.position.z = p.baseZ;
    }
  }
}
