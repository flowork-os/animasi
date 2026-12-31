import * as THREE from 'three';
import type { AdBillboardItem } from '../../sim/adBillboards.ts';
import type { ConvoyOrderEpisodePlan } from '../../sim/convoyOrder/index.ts';
import {
  attachTunnelAdBillboard,
  resolveTunnelAdItem,
  type AttachedAdBillboard,
} from '../colorTunnel/roadAndAdBuilder.ts';

export interface ConvoyRoadBuild {
  group: THREE.Group;
  adRigs: AttachedAdBillboard[];
  dispose: () => void;
}

function buildAdArch(opts: {
  name: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  pillarHex: string;
  stripeHex: string;
  stripeEmissive: string;
  adItem: AdBillboardItem;
  adScale: number;
}): { group: THREE.Group; adRig: AttachedAdBillboard } {
  const g = new THREE.Group();
  g.name = opts.name;
  g.position.set(opts.x, opts.y, opts.z);
  g.rotation.y = opts.rotY;

  const pillarMat = new THREE.MeshStandardMaterial({ color: opts.pillarHex, roughness: 0.35, metalness: 0.15 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3, metalness: 0.1 });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: opts.stripeHex,
    emissive: opts.stripeEmissive,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });

  // Wide drive-through portal so roaming vehicles & wagons never clip the pillars
  const pillarGeo = new THREE.BoxGeometry(1.05, 7.6, 1.05);
  const pL = new THREE.Mesh(pillarGeo, pillarMat);
  pL.position.set(-4.85, 3.8, 0);
  const pR = new THREE.Mesh(pillarGeo, pillarMat);
  pR.position.set(4.85, 3.8, 0);
  const cross = new THREE.Mesh(new THREE.BoxGeometry(11.1, 1.25, 1.2), trimMat);
  cross.position.set(0, 7.65, 0);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(10.7, 0.32, 1.3), stripeMat);
  stripe.position.set(0, 7.65, 0);
  g.add(pL, pR, cross, stripe);

  const adParent = new THREE.Group();
  adParent.position.set(0, 8.35, 0);
  adParent.scale.setScalar(opts.adScale);
  g.add(adParent);
  const adRig = attachTunnelAdBillboard(adParent, opts.adItem, 0);

  return { group: g, adRig };
}

/**
 * Builds freestanding drive-through Reklame arches over selected pickup blocks
 * plus the celebratory finish arch — with zero forced road track so the vehicle
 * roams naturally across the map while still passing under multiple ads.
 */
export function buildConvoyRoadAndGate(
  plan: ConvoyOrderEpisodePlan,
  groundSampler: (x: number, z: number) => number,
  adItems?: readonly AdBillboardItem[],
): ConvoyRoadBuild {
  const group = new THREE.Group();
  group.name = 'convoy_order_ad_arches';
  const adRigs: AttachedAdBillboard[] = [];

  // Drive-through Reklame checkpoint arches over selected pickup blocks
  for (const item of plan.items) {
    if (item.adSlotIndex === undefined) continue;
    const gy = groundSampler(item.x, item.z);
    const adItem = resolveTunnelAdItem(adItems, item.adSlotIndex);
    const arch = buildAdArch({
      name: `convoy_ad_checkpoint_${item.index}_${item.token}`,
      x: item.x,
      y: gy,
      z: item.z,
      rotY: item.headingRad,
      pillarHex: item.accentHex,
      stripeHex: item.colorHex,
      stripeEmissive: item.colorHex,
      adItem,
      adScale: 0.72,
    });
    group.add(arch.group);
    adRigs.push(arch.adRig);
  }

  // Golden celebratory finish arch with rotating Reklame banner
  const gateGy = groundSampler(plan.finishGate.x, plan.finishGate.z);
  const finishAd = resolveTunnelAdItem(adItems, plan.finishGate.adSlotIndex);
  const gate = buildAdArch({
    name: 'convoy_finish_gate',
    x: plan.finishGate.x,
    y: gateGy,
    z: plan.finishGate.z,
    rotY: plan.finishGate.rotY,
    pillarHex: '#0ea5e9',
    stripeHex: '#facc15',
    stripeEmissive: '#f59e0b',
    adItem: finishAd,
    adScale: 0.74,
  });
  group.add(gate.group);
  adRigs.push(gate.adRig);

  return {
    group,
    adRigs,
    dispose: () => {
      for (const rig of adRigs) {
        rig.group.parent?.remove(rig.group);
        rig.dispose();
      }
    },
  };
}
