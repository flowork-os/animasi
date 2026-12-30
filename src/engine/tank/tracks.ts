import * as THREE from 'three';
import type { ModelRig } from '../../objects/types.ts';
import { shadow } from '../../objects/shared.ts';
import type { TankMaterialPalette } from './textures.ts';

export interface TankTrackConfig {
  trackX: number;
  trackWidth: number;
  length: number;
  roadWheelCount: number;
  roadWheelRadius: number;
  roadWheelY: number;
  idlerZ: number;
  sprocketZ: number;
  endWheelY: number;
  endWheelRadius: number;
  wheelPaintMat: THREE.MeshStandardMaterial;
  palette: TankMaterialPalette;
  showReturnRollers?: boolean;
}

export function addTankTrackAssembly(
  rig: ModelRig,
  root: THREE.Group,
  bodyGroup: THREE.Group,
  cfg: TankTrackConfig,
): void {
  const beltThickness = 0.095;
  const frontX = Math.abs(cfg.idlerZ);
  const rearX = Math.abs(cfg.sprocketZ);
  const botHalf = frontX - cfg.endWheelRadius * 0.85;
  const botY = 0.0;
  const topY = cfg.endWheelY + cfg.endWheelRadius + beltThickness;

  const makeLoopGeo = (): THREE.ExtrudeGeometry => {
    const outer = new THREE.Shape();
    outer.moveTo(-botHalf, botY);
    outer.lineTo(botHalf, botY);
    outer.lineTo(frontX + cfg.endWheelRadius + beltThickness * 0.5, cfg.endWheelY - 0.05);
    outer.lineTo(frontX + cfg.endWheelRadius + beltThickness * 0.4, cfg.endWheelY + cfg.endWheelRadius * 0.85);
    outer.lineTo(frontX - cfg.endWheelRadius * 0.25, topY);
    outer.lineTo(-rearX + cfg.endWheelRadius * 0.25, topY);
    outer.lineTo(-rearX - cfg.endWheelRadius - beltThickness * 0.4, cfg.endWheelY + cfg.endWheelRadius * 0.85);
    outer.lineTo(-rearX - cfg.endWheelRadius - beltThickness * 0.5, cfg.endWheelY - 0.05);
    outer.closePath();

    const hole = new THREE.Path();
    const inBot = botY + beltThickness;
    const inTop = topY - beltThickness;
    hole.moveTo(-botHalf + 0.08, inBot);
    hole.lineTo(botHalf - 0.08, inBot);
    hole.lineTo(frontX + cfg.endWheelRadius - beltThickness * 0.5, cfg.endWheelY - 0.02);
    hole.lineTo(frontX + cfg.endWheelRadius - beltThickness * 0.5, cfg.endWheelY + cfg.endWheelRadius * 0.65);
    hole.lineTo(frontX - cfg.endWheelRadius * 0.35, inTop);
    hole.lineTo(-rearX + cfg.endWheelRadius * 0.35, inTop);
    hole.lineTo(-rearX - cfg.endWheelRadius + beltThickness * 0.5, cfg.endWheelY + cfg.endWheelRadius * 0.65);
    hole.lineTo(-rearX - cfg.endWheelRadius + beltThickness * 0.5, cfg.endWheelY - 0.02);
    hole.closePath();
    outer.holes.push(hole);

    const geo = new THREE.ExtrudeGeometry(outer, {
      depth: cfg.trackWidth,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 1,
      curveSegments: 6,
    });
    geo.translate(0, 0, -cfg.trackWidth / 2);
    geo.rotateY(Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  };

  const beltGeo = makeLoopGeo();
  ([-cfg.trackX, cfg.trackX] as const).forEach((tx) => {
    const sign = tx < 0 ? -1 : 1;
    const beltMesh = shadow(new THREE.Mesh(beltGeo, cfg.palette.trackBelt));
    beltMesh.position.set(tx, 0, 0);
    bodyGroup.add(beltMesh);

    const cleatW = cfg.trackWidth + 0.03;
    for (let i = 0; i < 12; i++) {
      const z = -botHalf + 0.14 + (i / 11) * (botHalf * 2 - 0.28);
      const cleat = new THREE.Mesh(new THREE.BoxGeometry(cleatW, 0.032, 0.09), cfg.palette.rubber);
      cleat.position.set(tx, 0.018, z);
      bodyGroup.add(cleat);
    }

    const span = (cfg.sprocketZ - cfg.idlerZ) - cfg.endWheelRadius * 2.1;
    const startZ = cfg.idlerZ + cfg.endWheelRadius * 1.05;
    for (let i = 0; i < cfg.roadWheelCount; i++) {
      const t = cfg.roadWheelCount === 1 ? 0.5 : i / (cfg.roadWheelCount - 1);
      const wz = startZ + t * span;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.34), cfg.palette.steel);
      arm.position.set(tx - sign * 0.22, cfg.roadWheelY + 0.08, wz - 0.1);
      arm.rotation.x = 0.26;
      bodyGroup.add(arm);

      const wPivot = new THREE.Group();
      wPivot.position.set(tx, cfg.roadWheelY, wz);
      for (const sideOff of [-cfg.trackWidth * 0.26, cfg.trackWidth * 0.26]) {
        const tire = shadow(new THREE.Mesh(new THREE.CylinderGeometry(cfg.roadWheelRadius, cfg.roadWheelRadius, cfg.trackWidth * 0.36, 14), cfg.palette.rubber));
        tire.rotation.z = Math.PI / 2;
        tire.position.x = sideOff;
        wPivot.add(tire);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(cfg.roadWheelRadius * 0.74, cfg.roadWheelRadius * 0.74, cfg.trackWidth * 0.38, 12), cfg.wheelPaintMat);
        rim.rotation.z = Math.PI / 2;
        rim.position.x = sideOff;
        wPivot.add(rim);
      }
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(cfg.roadWheelRadius * 0.3, cfg.roadWheelRadius * 0.33, cfg.trackWidth * 0.96, 10), cfg.palette.steel);
      hub.rotation.z = Math.PI / 2;
      wPivot.add(hub);
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, cfg.trackWidth * 1.02, 6), cfg.palette.gunMetal);
      bolt.rotation.z = Math.PI / 2;
      wPivot.add(bolt);
      root.add(wPivot);
      rig.wheels.push(wPivot);
    }

    if (cfg.showReturnRollers !== false) {
      for (const rz of [-1.25, 0, 1.25]) {
        const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, cfg.trackWidth * 0.7, 8), cfg.palette.steel);
        roller.rotation.z = Math.PI / 2;
        roller.position.set(tx, topY - 0.17, rz);
        bodyGroup.add(roller);
      }
    }

    const idlerPivot = new THREE.Group();
    idlerPivot.position.set(tx, cfg.endWheelY, cfg.idlerZ);
    const idlerRim = shadow(new THREE.Mesh(new THREE.CylinderGeometry(cfg.endWheelRadius, cfg.endWheelRadius, cfg.trackWidth * 0.88, 14), cfg.palette.steel));
    idlerRim.rotation.z = Math.PI / 2;
    idlerPivot.add(idlerRim);
    const idlerCap = new THREE.Mesh(new THREE.CylinderGeometry(cfg.endWheelRadius * 0.56, cfg.endWheelRadius * 0.56, cfg.trackWidth * 0.96, 10), cfg.wheelPaintMat);
    idlerCap.rotation.z = Math.PI / 2;
    idlerPivot.add(idlerCap);
    root.add(idlerPivot);
    rig.wheels.push(idlerPivot);

    const spPivot = new THREE.Group();
    spPivot.position.set(tx, cfg.endWheelY, cfg.sprocketZ);
    const spCore = shadow(new THREE.Mesh(new THREE.CylinderGeometry(cfg.endWheelRadius * 0.92, cfg.endWheelRadius * 0.92, cfg.trackWidth * 0.88, 12), cfg.palette.gunMetal));
    spCore.rotation.z = Math.PI / 2;
    spPivot.add(spCore);
    for (let t = 0; t < 10; t++) {
      const a = (t / 10) * Math.PI * 2;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(cfg.trackWidth * 0.94, 0.075, 0.085), cfg.palette.steel);
      tooth.position.set(0, Math.sin(a) * (cfg.endWheelRadius * 0.94), Math.cos(a) * (cfg.endWheelRadius * 0.94));
      tooth.rotation.x = -a;
      spPivot.add(tooth);
    }
    const spHub = new THREE.Mesh(new THREE.CylinderGeometry(cfg.endWheelRadius * 0.42, cfg.endWheelRadius * 0.46, cfg.trackWidth * 1.04, 10), cfg.palette.steel);
    spHub.rotation.z = Math.PI / 2;
    spPivot.add(spHub);
    root.add(spPivot);
    rig.wheels.push(spPivot);
  });
}
