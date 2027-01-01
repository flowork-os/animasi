import type { VClipAction } from '../../sim/vclip/types.ts';
import type { VClipCharacterRig } from '../characters/index.ts';
import { applyWaitBusRain } from './wait_bus_rain/index.ts';
import { applyFoggyWindowWrite } from './foggy_window_write/index.ts';
import { applyCliffWatch } from './cliff_watch/index.ts';
import { applyWaitPhoneCall } from './wait_phone_call/index.ts';
import { applyColdGlassBar } from './cold_glass_bar/index.ts';
import { applyLookCalendar } from './look_calendar/index.ts';
import { applyBridgeNightStand } from './bridge_night_stand/index.ts';
import { applyTossPhoneBed } from './toss_phone_bed/index.ts';
import { applyPushChair } from './push_chair/index.ts';
import { applyCrumplePaper } from './crumple_paper/index.ts';
import { applyDropPhotoFrame } from './drop_photo_frame/index.ts';
import { applyKneelExhausted } from './kneel_exhausted/index.ts';
import { applyGripFenceRain } from './grip_fence_rain/index.ts';
import { applyPlayVinyl } from './play_vinyl/index.ts';
import { applyBrewPourover } from './brew_pourover/index.ts';
import { applyLightCandle } from './light_candle/index.ts';
import { applyReadHammock } from './read_hammock/index.ts';
import { applyFlyKiteSolo } from './fly_kite_solo/index.ts';
import { applyFeedStrayCat } from './feed_stray_cat/index.ts';
import { applyDipFeetWater } from './dip_feet_water/index.ts';
import { applyOpenGateOut } from './open_gate_out/index.ts';
import { applyClimbRooftopStairs } from './climb_rooftop_stairs/index.ts';
import { applyTagSuitcase } from './tag_suitcase/index.ts';
import { applyStandBoatBow } from './stand_boat_bow/index.ts';
import { applyTurnOnLamp } from './turn_on_lamp/index.ts';

type ActionFn = (rig: VClipCharacterRig, t: number, beatPulse01: number, phaseOffset: number, vocalMid01?: number, localSec?: number) => void;

export const FASE12_SOLO_ACTIONS: Partial<Record<VClipAction, ActionFn>> = {
  wait_bus_rain: applyWaitBusRain,
  foggy_window_write: applyFoggyWindowWrite,
  cliff_watch: applyCliffWatch,
  wait_phone_call: applyWaitPhoneCall,
  cold_glass_bar: applyColdGlassBar,
  look_calendar: applyLookCalendar,
  bridge_night_stand: applyBridgeNightStand,
  toss_phone_bed: applyTossPhoneBed,
  push_chair: applyPushChair,
  crumple_paper: applyCrumplePaper,
  drop_photo_frame: applyDropPhotoFrame,
  kneel_exhausted: applyKneelExhausted,
  grip_fence_rain: applyGripFenceRain,
  play_vinyl: applyPlayVinyl,
  brew_pourover: applyBrewPourover,
  light_candle: applyLightCandle,
  read_hammock: applyReadHammock,
  fly_kite_solo: applyFlyKiteSolo,
  feed_stray_cat: applyFeedStrayCat,
  dip_feet_water: applyDipFeetWater,
  open_gate_out: applyOpenGateOut,
  climb_rooftop_stairs: applyClimbRooftopStairs,
  tag_suitcase: applyTagSuitcase,
  stand_boat_bow: applyStandBoatBow,
  turn_on_lamp: applyTurnOnLamp,
};
