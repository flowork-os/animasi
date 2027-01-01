import type { VClipAction } from '../../sim/vclip/types.ts';
import type { VClipCharacterRig } from '../characters/index.ts';
import { applyDuoClubDance } from './duo_club_dance/index.ts';
import { applyDuoConcertCrowd } from './duo_concert_crowd/index.ts';
import { applyDuoStageSpotlight } from './duo_stage_spotlight/index.ts';
import { applyDuoBandJam } from './duo_band_jam/index.ts';

type ActionFn = (rig: VClipCharacterRig, t: number, beatPulse01: number, phaseOffset: number, vocalMid01?: number, localSec?: number) => void;

export const FASE13_DUO_ACTIONS: Partial<Record<VClipAction, ActionFn>> = {
  duo_club_dance: applyDuoClubDance,
  duo_concert_crowd: applyDuoConcertCrowd,
  duo_stage_spotlight: applyDuoStageSpotlight,
  duo_band_jam: applyDuoBandJam,
};
