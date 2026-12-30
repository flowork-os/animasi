import * as THREE from 'three';
import { createContactShadowTexture } from '../proceduralTextures.ts';

export interface SelectionAndQuizRingsHandle {
  contactShadowTex: THREE.CanvasTexture;
  selectionRing: THREE.Mesh;
  primaryRoleRing: THREE.Mesh;
  secondaryRoleRing: THREE.Mesh;
  quizBeaconGroup: THREE.Group;
  quizBeam: THREE.Mesh;
  quizRing: THREE.Mesh;
  quizDiamond: THREE.Mesh;
}

export function createSelectionAndQuizRings(scene: THREE.Scene): SelectionAndQuizRingsHandle {
  const contactShadowTex = createContactShadowTexture();

  const selectionRing = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.38, 32),
    new THREE.MeshBasicMaterial({
      color: '#f59e0b',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    }),
  );
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.visible = false;
  scene.add(selectionRing);

  const primaryRoleRing = new THREE.Mesh(
    new THREE.RingGeometry(1.08, 1.24, 32),
    new THREE.MeshBasicMaterial({
      color: '#10b981',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    }),
  );
  primaryRoleRing.rotation.x = -Math.PI / 2;
  primaryRoleRing.visible = false;
  scene.add(primaryRoleRing);

  const secondaryRoleRing = new THREE.Mesh(
    new THREE.RingGeometry(1.08, 1.24, 32),
    new THREE.MeshBasicMaterial({
      color: '#0ea5e9',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    }),
  );
  secondaryRoleRing.rotation.x = -Math.PI / 2;
  secondaryRoleRing.visible = false;
  scene.add(secondaryRoleRing);

  const quizBeaconGroup = new THREE.Group();
  const quizBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 3.0, 26, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#facc15',
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  quizBeam.position.y = 13;

  const quizRing = new THREE.Mesh(
    new THREE.RingGeometry(2.4, 3.0, 32),
    new THREE.MeshBasicMaterial({
      color: '#fde047',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    }),
  );
  quizRing.rotation.x = -Math.PI / 2;
  quizRing.position.y = 0.25;

  const quizDiamond = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.15, 0),
    new THREE.MeshBasicMaterial({ color: '#fde047' }),
  );
  quizDiamond.position.y = 7.2;

  quizBeaconGroup.add(quizBeam, quizRing, quizDiamond);
  quizBeaconGroup.visible = false;
  scene.add(quizBeaconGroup);

  return {
    contactShadowTex,
    selectionRing,
    primaryRoleRing,
    secondaryRoleRing,
    quizBeaconGroup,
    quizBeam,
    quizRing,
    quizDiamond,
  };
}
