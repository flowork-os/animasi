import type { VClipPropId } from '../../sim/vclip/types.ts';
import type { VClipCoreRig } from '../characters/buildCharacterCore.ts';
import { createGuitarProp } from './guitar/index.ts';
import { createHeadphonesProp } from './headphones/index.ts';
import { createScarfProp } from './scarf/index.ts';
import { createUmbrellaProp, type VClipPropMount } from './umbrella/index.ts';

export interface VClipActiveProp {
  id: VClipPropId;
  mount: VClipPropMount;
}

export function mountPropPlugin(
  propId: VClipPropId | undefined,
  color: string,
  rig: VClipCoreRig,
): VClipActiveProp | null {
  if (!propId || propId === 'none') return null;
  if (propId === 'umbrella') {
    const mount = createUmbrellaProp(color);
    rig.handRSocket.add(mount.group);
    return { id: propId, mount };
  }
  if (propId === 'guitar') {
    const mount = createGuitarProp(color);
    rig.torsoSocket.add(mount.group);
    return { id: propId, mount };
  }
  if (propId === 'headphones') {
    const mount = createHeadphonesProp(color);
    rig.hatSocket.add(mount.group);
    return { id: propId, mount };
  }
  const mount = createScarfProp(color);
  rig.collarSocket.add(mount.group);
  return { id: propId, mount };
}
