import * as THREE from 'three';
import type {
  VClipCharacterStyle,
  VClipHatId,
  VClipOutfitId,
  VClipPropId,
  VClipShoeId,
} from '../../sim/vclip/types.ts';
import { VCLIP_EXPRESSION_SPECS, type VClipCharacterActingState } from '../../sim/vclip/storyArc.ts';
import { createHatPlugin, type VClipHatMount } from '../hats/index.ts';
import { mountOutfitPlugin, type VClipOutfitMount } from '../outfits/index.ts';
import { mountPropPlugin, type VClipActiveProp } from '../props/index.ts';
import { createShoePairPlugin, type VClipShoeMount } from '../shoes/index.ts';
import { buildMvBoyCore } from './mv_boy/index.ts';
import { buildMvGirlCore } from './mv_girl/index.ts';
import type { VClipGender } from './buildCharacterCore.ts';
import { getWardrobePatternTexture } from './wardrobeTexture.ts';

const _tmpParentQ = new THREE.Quaternion();
const _tmpInvQ = new THREE.Quaternion();

export type { VClipGender };

export interface VClipCharacterRig {
  gender: VClipGender;
  root: THREE.Group;
  hips: THREE.Group;
  spine: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  hairTail?: THREE.Mesh;
  coatTail?: THREE.Mesh;
  updateStyle: (style: VClipCharacterStyle) => void;
  setInVehicle: (inVehicle: boolean) => void;
  setActionPropHidden: (hidden: boolean) => void;
  getRightHandWorldPos: (out: THREE.Vector3) => THREE.Vector3;
  applyActing: (acting: VClipCharacterActingState) => void;
  updatePropOrientation: () => void;
  dispose: () => void;
}

export function createVClipCharacterRig(
  gender: VClipGender,
  initialStyle: VClipCharacterStyle,
): VClipCharacterRig {
  const core = gender === 'girl' ? buildMvGirlCore(initialStyle) : buildMvBoyCore(initialStyle);

  let activeOutfitId: VClipOutfitId | null = null;
  let activeOutfit: VClipOutfitMount | null = null;
  let activeHatId: VClipHatId | null = null;
  let activeHat: VClipHatMount | null = null;
  let activeShoeId: VClipShoeId | null = null;
  let activeShoes: { left: VClipShoeMount; right: VClipShoeMount } | null = null;
  let activePropId: VClipPropId | null = null;
  let activeProp: VClipActiveProp | null = null;
  let activePatternKey = '';
  let inVehicle = false;
  let actionPropHidden = false;

  const syncPropVisibility = () => {
    if (!activeProp) return;
    const hideForCar = inVehicle && (activeProp.id === 'umbrella' || activeProp.id === 'guitar');
    const hideForAct = actionPropHidden && (activeProp.id === 'umbrella' || activeProp.id === 'guitar' || activeProp.id === 'headphones');
    activeProp.mount.group.visible = !hideForCar && !hideForAct;
  };

  const rig: VClipCharacterRig = {
    gender: core.gender,
    root: core.root,
    hips: core.hips,
    spine: core.spine,
    head: core.head,
    leftShoulder: core.leftShoulder,
    leftElbow: core.leftElbow,
    rightShoulder: core.rightShoulder,
    rightElbow: core.rightElbow,
    leftHip: core.leftHip,
    leftKnee: core.leftKnee,
    rightHip: core.rightHip,
    rightKnee: core.rightKnee,
    hairTail: core.hairTail,
    coatTail: undefined,
    updateStyle: (style: VClipCharacterStyle) => {
      core.skinMat.color.set(style.skinColor);
      core.hairMat.color.set(style.hairColor);
      core.outfitMat.color.set(style.outfitColor);
      core.accentMat.color.set(style.accentColor);
      const nextPattern = style.pattern ?? 'solid';
      const patKey = `${nextPattern}|${style.outfitColor}|${style.accentColor}`;
      if (activePatternKey !== patKey) {
        activePatternKey = patKey;
        core.outfitMat.map = getWardrobePatternTexture(nextPattern, style.outfitColor, style.accentColor);
        core.outfitMat.needsUpdate = true;
      }

      const nextOutfit: VClipOutfitId = style.outfitId ?? (gender === 'girl' ? 'coat' : 'jacket');
      if (activeOutfitId !== nextOutfit) {
        activeOutfit?.dispose();
        activeOutfit = mountOutfitPlugin(nextOutfit, core);
        activeOutfitId = nextOutfit;
        rig.coatTail = activeOutfit.coatTail;
      }

      const nextHat: VClipHatId = style.hatId ?? 'none';
      const hatColor = style.hatColor ?? '#1e293b';
      if (activeHatId !== nextHat) {
        if (activeHat) {
          activeHat.group.parent?.remove(activeHat.group);
          activeHat.dispose();
        }
        activeHat = createHatPlugin(nextHat, hatColor);
        if (activeHat) core.hatSocket.add(activeHat.group);
        activeHatId = nextHat;
      } else if (activeHat) {
        activeHat.setColor(hatColor);
      }

      const nextShoe: VClipShoeId = style.shoeId ?? (gender === 'girl' ? 'boots' : 'sneakers');
      const shoeColor = style.shoeColor ?? '#1e2430';
      if (activeShoeId !== nextShoe) {
        if (activeShoes) {
          activeShoes.left.group.parent?.remove(activeShoes.left.group);
          activeShoes.right.group.parent?.remove(activeShoes.right.group);
          activeShoes.left.dispose();
          activeShoes.right.dispose();
        }
        activeShoes = createShoePairPlugin(nextShoe, shoeColor);
        core.footLSocket.add(activeShoes.left.group);
        core.footRSocket.add(activeShoes.right.group);
        activeShoeId = nextShoe;
      } else if (activeShoes) {
        activeShoes.left.setColor(shoeColor);
        activeShoes.right.setColor(shoeColor);
      }

      const nextProp: VClipPropId = style.propId ?? 'none';
      const propColor = style.propColor ?? '#cbd5e1';
      if (activePropId !== nextProp) {
        if (activeProp) {
          activeProp.mount.group.parent?.remove(activeProp.mount.group);
          activeProp.mount.dispose();
        }
        activeProp = mountPropPlugin(nextProp, propColor, core);
        activePropId = nextProp;
      } else if (activeProp) {
        activeProp.mount.setColor(propColor);
      }
      syncPropVisibility();
      if (rig.coatTail) rig.coatTail.visible = !inVehicle;
    },
    setInVehicle: (flag: boolean) => {
      inVehicle = flag;
      if (rig.coatTail) rig.coatTail.visible = !flag;
      syncPropVisibility();
    },
    setActionPropHidden: (hidden: boolean) => {
      actionPropHidden = hidden;
      syncPropVisibility();
    },
    getRightHandWorldPos: (out: THREE.Vector3) => {
      core.root.updateMatrixWorld(true);
      return core.handRSocket.getWorldPosition(out);
    },
    applyActing: (acting: VClipCharacterActingState) => {
      const spec = VCLIP_EXPRESSION_SPECS[acting.expression] ?? VCLIP_EXPRESSION_SPECS.neutral;
      const blinkMul = 1 - acting.blink01 * 0.88;
      core.leftEye.scale.y = Math.max(0.12, spec.eyeScaleY * (spec.leftEyeScaleYMul ?? 1) * blinkMul);
      core.rightEye.scale.y = Math.max(0.12, spec.eyeScaleY * (spec.rightEyeScaleYMul ?? 1) * blinkMul);
      core.leftBrow.position.y = spec.browOffsetY + (spec.leftBrowOffsetYDelta ?? 0);
      core.rightBrow.position.y = spec.browOffsetY + (spec.rightBrowOffsetYDelta ?? 0);
      core.leftBrow.rotation.z = acting.browTiltRad + (spec.leftBrowTiltOffset ?? 0);
      core.rightBrow.rotation.z = -acting.browTiltRad + (spec.rightBrowTiltOffset ?? 0);
      const mouthW = acting.expression === 'singing'
        ? 0.88 + acting.mouthOpen01 * 0.42
        : spec.mouthScaleX;
      const mouthH = acting.expression === 'singing'
        ? 0.45 + acting.mouthOpen01 * 1.45
        : spec.mouthScaleY;
      core.mouth.position.x = spec.mouthOffsetX ?? 0;
      core.mouth.rotation.z = spec.mouthTiltRad ?? 0;
      core.mouth.scale.set(mouthW, mouthH, 1);
      if (acting.headPitchOffset) core.head.rotation.x += acting.headPitchOffset;
      const t = acting.timeSec;
      const wind = acting.windStrength01;
      const gust = Math.sin(t * 2.8) * 0.1 + Math.sin(t * 6.1) * 0.04;
      core.bangs.rotation.x = 0.20 + wind * 0.08 + gust * wind * 0.5;
      if (rig.hairTail) {
        rig.hairTail.rotation.x = 0.14 + wind * 0.28 + gust * wind * 1.1;
        rig.hairTail.rotation.z = Math.cos(t * 2.2) * 0.14 * wind;
      }
      if (rig.coatTail) {
        rig.coatTail.rotation.x = 0.16 + wind * 0.26 + Math.sin(t * 3.1) * 0.09 * wind;
        rig.coatTail.rotation.z = Math.sin(t * 2.0) * 0.1 * wind;
      }
    },
    updatePropOrientation: () => {
      if (!activeProp || activeProp.id !== 'umbrella' || !activeProp.mount.group.visible) return;
      core.root.updateMatrixWorld(true);
      const parent = activeProp.mount.group.parent;
      if (!parent) return;
      parent.getWorldQuaternion(_tmpParentQ);
      _tmpInvQ.copy(_tmpParentQ).invert();
      activeProp.mount.group.quaternion.copy(_tmpInvQ);
    },
    dispose: () => {
      activeOutfit?.dispose();
      activeHat?.dispose();
      activeShoes?.left.dispose();
      activeShoes?.right.dispose();
      activeProp?.mount.dispose();
      core.dispose();
    },
  };

  rig.updateStyle(initialStyle);
  return rig;
}
