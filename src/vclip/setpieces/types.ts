import type * as THREE from 'three';
import type { VClipColorGrade } from '../../sim/vclip/types.ts';

export interface VClipSetpieceRef {
  group: THREE.Group;
  update: (timeSec: number, beatPulse01: number, grade: VClipColorGrade) => void;
  dispose: () => void;
}
