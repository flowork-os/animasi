import type { VClipAction } from '../../sim/vclip/types.ts';
import type { VClipCharacterRig } from '../characters/index.ts';
import { applyDuoFerrisRide } from './duo_ferris_ride/index.ts';
import { applyDuoRollerCoaster } from './duo_roller_coaster/index.ts';
import { applyDuoCarousel } from './duo_carousel/index.ts';
import { applyDuoHotAirBalloon } from './duo_hot_air_balloon/index.ts';
import { applyDuoTandemBike } from './duo_tandem_bike/index.ts';
import { applyDuoFerryDeck } from './duo_ferry_deck/index.ts';
import { applyDuoFlyKite } from './duo_fly_kite/index.ts';
import { applyDuoSnowPlay } from './duo_snow_play/index.ts';
import { applyDuoNightBbq } from './duo_night_bbq/index.ts';
import { applyDuoClawMachine } from './duo_claw_machine/index.ts';
import { applyDuoNightMarket } from './duo_night_market/index.ts';
import { applyDuoKaraoke } from './duo_karaoke/index.ts';
import { applyDuoSkatingPair } from './duo_skating_pair/index.ts';
import { applyDuoShareEarphone } from './duo_share_earphone/index.ts';
import { applyDuoLoveLock } from './duo_love_lock/index.ts';
import { applyDuoWishRibbon } from './duo_wish_ribbon/index.ts';
import { applyDuoStringDance } from './duo_string_dance/index.ts';
import { applyDuoMeteorShower } from './duo_meteor_shower/index.ts';
import { applyDuoWipeRain } from './duo_wipe_rain/index.ts';
import { applyDuoShareJacket } from './duo_share_jacket/index.ts';
import { applyDuoDrawSand } from './duo_draw_sand/index.ts';
import { applyDuoReleaseLantern } from './duo_release_lantern/index.ts';
import { applyDuoGrabHand } from './duo_grab_hand/index.ts';
import { applyDuoThrowRing } from './duo_throw_ring/index.ts';
import { applyDuoDoorApart } from './duo_door_apart/index.ts';
import { applyDuoBrushPast } from './duo_brush_past/index.ts';
import { applyDuoRainArgue } from './duo_rain_argue/index.ts';
import { applyDuoTurnOffLight } from './duo_turn_off_light/index.ts';
import { applyDuoPinkyPromise } from './duo_pinky_promise/index.ts';
import { applyDuoPullTrain } from './duo_pull_train/index.ts';
import { applyDuoWalkGate } from './duo_walk_gate/index.ts';
import { applyDuoStairsRest } from './duo_stairs_rest/index.ts';
import { applyDuoReleaseBalloon } from './duo_release_balloon/index.ts';
import { applyDuoBackLean } from './duo_back_lean/index.ts';

type ActionFn = (rig: VClipCharacterRig, t: number, beatPulse01: number, phaseOffset: number, vocalMid01?: number, localSec?: number) => void;

export const FASE12_DUO_ACTIONS: Partial<Record<VClipAction, ActionFn>> = {
  duo_ferris_ride: applyDuoFerrisRide,
  duo_roller_coaster: applyDuoRollerCoaster,
  duo_carousel: applyDuoCarousel,
  duo_hot_air_balloon: applyDuoHotAirBalloon,
  duo_tandem_bike: applyDuoTandemBike,
  duo_ferry_deck: applyDuoFerryDeck,
  duo_fly_kite: applyDuoFlyKite,
  duo_snow_play: applyDuoSnowPlay,
  duo_night_bbq: applyDuoNightBbq,
  duo_claw_machine: applyDuoClawMachine,
  duo_night_market: applyDuoNightMarket,
  duo_karaoke: applyDuoKaraoke,
  duo_skating_pair: applyDuoSkatingPair,
  duo_share_earphone: applyDuoShareEarphone,
  duo_love_lock: applyDuoLoveLock,
  duo_wish_ribbon: applyDuoWishRibbon,
  duo_string_dance: applyDuoStringDance,
  duo_meteor_shower: applyDuoMeteorShower,
  duo_wipe_rain: applyDuoWipeRain,
  duo_share_jacket: applyDuoShareJacket,
  duo_draw_sand: applyDuoDrawSand,
  duo_release_lantern: applyDuoReleaseLantern,
  duo_grab_hand: applyDuoGrabHand,
  duo_throw_ring: applyDuoThrowRing,
  duo_door_apart: applyDuoDoorApart,
  duo_brush_past: applyDuoBrushPast,
  duo_rain_argue: applyDuoRainArgue,
  duo_turn_off_light: applyDuoTurnOffLight,
  duo_pinky_promise: applyDuoPinkyPromise,
  duo_pull_train: applyDuoPullTrain,
  duo_walk_gate: applyDuoWalkGate,
  duo_stairs_rest: applyDuoStairsRest,
  duo_release_balloon: applyDuoReleaseBalloon,
  duo_back_lean: applyDuoBackLean,
};
