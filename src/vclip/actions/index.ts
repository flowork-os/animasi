import type { VClipAction } from '../../sim/vclip/types.ts';
import type { VClipCharacterRig } from '../characters/index.ts';
import { VCLIP_ACTIONS_PLUGINS } from '../registry.generated.ts';
import { applyCarWindowView } from './car_window_view/index.ts';
import { applyDriveCruise } from './drive_cruise/index.ts';
import { applyDropUmbrella } from './drop_umbrella/index.ts';
import { applyDuoApart } from './duo_apart/index.ts';
import { applyDuoArgue } from './duo_argue/index.ts';
import { applyDuoBackToBack } from './duo_back_to_back/index.ts';
import { applyDuoCinema } from './duo_cinema/index.ts';
import { applyDuoHoldHands } from './duo_hold_hands/index.ts';
import { applyDuoCampfire } from './duo_campfire/index.ts';
import { applyDuoGiveFlower } from './duo_give_flower/index.ts';
import { applyDuoHorseRide } from './duo_horse_ride/index.ts';
import { applyDuoHug } from './duo_hug/index.ts';
import { applyDuoMakeUp } from './duo_make_up/index.ts';
import { applyDuoMotorRide } from './duo_motor_ride/index.ts';
import { applyDuoSlowDance } from './duo_slow_dance/index.ts';
import { applyDuoStargaze } from './duo_stargaze/index.ts';
import { applyDuoUmbrella } from './duo_umbrella/index.ts';
import { applyDuoWalk } from './duo_walk/index.ts';
import { applyDuoWalkAway } from './duo_walk_away/index.ts';
import { applyDuoWaveGoodbye } from './duo_wave_goodbye/index.ts';
import { applyHugKnees } from './hug_knees/index.ts';
import { applyLookSky } from './look_sky/index.ts';
import { applyPackSuitcase } from './pack_suitcase/index.ts';
import { applyPaperPlane } from './paper_plane/index.ts';
import { applyPickFlower } from './pick_flower/index.ts';
import { applyPlayGuitarSolo } from './play_guitar_solo/index.ts';
import { applyReadLetter } from './read_letter/index.ts';
import { applyReleaseLantern } from './release_lantern/index.ts';
import { applyRunDramatic } from './run_dramatic/index.ts';
import { applyShoutSky } from './shout_sky/index.ts';
import { applySipCoffee } from './sip_coffee/index.ts';
import { applySitBench } from './sit_bench/index.ts';
import { applySitThink } from './sit_think/index.ts';
import { applySmashGuitar } from './smash_guitar/index.ts';
import { applyStretchSunrise } from './stretch_sunrise/index.ts';
import { applySwaySing } from './sway_sing/index.ts';
import { applyThrowStone } from './throw_stone/index.ts';
import { applyWalkNormal } from './walk_normal/index.ts';
import { applyWalkSad } from './walk_sad/index.ts';
import { applyWindowRain } from './window_rain/index.ts';
import { applyWriteLetter } from './write_letter/index.ts';
import { applyLookPhoto } from './look_photo/index.ts';
import { applyTearLetter } from './tear_letter/index.ts';
import { applyWaterPlant } from './water_plant/index.ts';
import { applyListenHeadphones } from './listen_headphones/index.ts';
import { applyHoldSparkler } from './hold_sparkler/index.ts';
import { applyDuoWatchSunset } from './duo_watch_sunset/index.ts';
import { applyDuoShareScarf } from './duo_share_scarf/index.ts';
import { applyDuoPicnic } from './duo_picnic/index.ts';
import { applyDuoBirthday } from './duo_birthday/index.ts';
import { applyDuoComfort } from './duo_comfort/index.ts';
import { applyTakePhoto } from './take_photo/index.ts';
import { applyPaintCanvas } from './paint_canvas/index.ts';
import { applySitSwing } from './sit_swing/index.ts';
import { applyCheckWatch } from './check_watch/index.ts';
import { applyCoverFace } from './cover_face/index.ts';
import { applyDuoSelfie } from './duo_selfie/index.ts';
import { applyDuoCafeDate } from './duo_cafe_date/index.ts';
import { applyDuoDuetMusic } from './duo_duet_music/index.ts';
import { applyDuoPlayRain } from './duo_play_rain/index.ts';
import { applyDuoHappyWave } from './duo_happy_wave/index.ts';
import { applySweepDesk } from './sweep_desk/index.ts';
import { applyPoundTable } from './pound_table/index.ts';
import { applyLookMirror } from './look_mirror/index.ts';
import { applyCloseDoor } from './close_door/index.ts';
import { applyPlaceRing } from './place_ring/index.ts';
import { applyDuoRowboat } from './duo_rowboat/index.ts';
import { applyDuoReturnBox } from './duo_return_box/index.ts';
import { applyDuoAwkwardMeet } from './duo_awkward_meet/index.ts';
import { applyDuoQuietBench } from './duo_quiet_bench/index.ts';
import { applyDuoChaseStay } from './duo_chase_stay/index.ts';
import { applyStandPier } from './stand_pier/index.ts';
import { applyRipDiary } from './rip_diary/index.ts';
import { applyWalkTracks } from './walk_tracks/index.ts';
import { applyKickSand } from './kick_sand/index.ts';
import { applyOpenCurtain } from './open_curtain/index.ts';
import { applySmileAhead } from './smile_ahead/index.ts';
import { applyDuoRoadTrip } from './duo_road_trip/index.ts';
import { applyDuoTrainRide } from './duo_train_ride/index.ts';
import { applyDuoAmusementPark } from './duo_amusement_park/index.ts';
import { applyDuoJealous } from './duo_jealous/index.ts';
import { applyOpenGate } from './open_gate/index.ts';
import { applyWipeFogWindow } from './wipe_fog_window/index.ts';
import { applyStandRainBusstop } from './stand_rain_busstop/index.ts';
import { applyTieShoelaces } from './tie_shoelaces/index.ts';
import { applyTurnOnDeskLamp } from './turn_on_desk_lamp/index.ts';
import { applyExitTunnelLight } from './exit_tunnel_light/index.ts';
import { applyRollCarWindow } from './roll_car_window/index.ts';
import { applyDuoRailLean } from './duo_rail_lean/index.ts';
import { FASE12_DUO_ACTIONS } from './fase12DuoActions.ts';
import { FASE12_SOLO_ACTIONS } from './fase12SoloActions.ts';
import { FASE13_DUO_ACTIONS } from './fase13DuoActions.ts';
import { FASE13_SOLO_ACTIONS } from './fase13SoloActions.ts';

type ActionFn = (rig: VClipCharacterRig, t: number, beatPulse01: number, phaseOffset: number, vocalMid01?: number, localSec?: number) => void;

const ACTION_PLUGINS: Partial<Record<VClipAction, ActionFn>> = {
  walk_normal: applyWalkNormal, walk_sad: applyWalkSad, run_dramatic: applyRunDramatic,
  sit_bench: applySitBench, sit_think: applySitThink, look_sky: applyLookSky, sway_sing: applySwaySing,
  drive_cruise: applyDriveCruise, car_window_view: applyCarWindowView,
  duo_walk: applyDuoWalk, duo_apart: applyDuoApart,
  write_letter: applyWriteLetter, read_letter: applyReadLetter, window_rain: applyWindowRain,
  pick_flower: applyPickFlower, sip_coffee: applySipCoffee, smash_guitar: applySmashGuitar,
  shout_sky: applyShoutSky, drop_umbrella: applyDropUmbrella, pack_suitcase: applyPackSuitcase,
  stretch_sunrise: applyStretchSunrise,
  duo_argue: applyDuoArgue, duo_back_to_back: applyDuoBackToBack,
  duo_walk_away: applyDuoWalkAway, duo_wave_goodbye: applyDuoWaveGoodbye,
  duo_umbrella: applyDuoUmbrella, duo_hold_hands: applyDuoHoldHands,
  duo_cinema: applyDuoCinema, duo_horse_ride: applyDuoHorseRide, duo_hug: applyDuoHug,
  duo_motor_ride: applyDuoMotorRide,
  release_lantern: applyReleaseLantern, throw_stone: applyThrowStone, hug_knees: applyHugKnees,
  play_guitar_solo: applyPlayGuitarSolo, paper_plane: applyPaperPlane,
  duo_campfire: applyDuoCampfire, duo_slow_dance: applyDuoSlowDance, duo_give_flower: applyDuoGiveFlower,
  duo_stargaze: applyDuoStargaze, duo_make_up: applyDuoMakeUp,
  look_photo: applyLookPhoto, tear_letter: applyTearLetter, water_plant: applyWaterPlant,
  listen_headphones: applyListenHeadphones, hold_sparkler: applyHoldSparkler,
  duo_watch_sunset: applyDuoWatchSunset, duo_share_scarf: applyDuoShareScarf,
  duo_picnic: applyDuoPicnic, duo_birthday: applyDuoBirthday, duo_comfort: applyDuoComfort,
  take_photo: applyTakePhoto, paint_canvas: applyPaintCanvas, sit_swing: applySitSwing,
  check_watch: applyCheckWatch, cover_face: applyCoverFace,
  duo_selfie: applyDuoSelfie, duo_cafe_date: applyDuoCafeDate, duo_duet_music: applyDuoDuetMusic,
  duo_play_rain: applyDuoPlayRain, duo_happy_wave: applyDuoHappyWave,
  sweep_desk: applySweepDesk, pound_table: applyPoundTable, look_mirror: applyLookMirror,
  close_door: applyCloseDoor, place_ring: applyPlaceRing,
  duo_rowboat: applyDuoRowboat, duo_return_box: applyDuoReturnBox,
  duo_awkward_meet: applyDuoAwkwardMeet, duo_quiet_bench: applyDuoQuietBench,
  duo_chase_stay: applyDuoChaseStay,
  stand_pier: applyStandPier, rip_diary: applyRipDiary, walk_tracks: applyWalkTracks,
  kick_sand: applyKickSand, open_curtain: applyOpenCurtain, smile_ahead: applySmileAhead,
  duo_road_trip: applyDuoRoadTrip, duo_train_ride: applyDuoTrainRide,
  duo_amusement_park: applyDuoAmusementPark, duo_jealous: applyDuoJealous,
  open_gate: applyOpenGate, wipe_fog_window: applyWipeFogWindow,
  stand_rain_busstop: applyStandRainBusstop, tie_shoelaces: applyTieShoelaces,
  turn_on_desk_lamp: applyTurnOnDeskLamp, exit_tunnel_light: applyExitTunnelLight,
  roll_car_window: applyRollCarWindow, duo_rail_lean: applyDuoRailLean,
  ...FASE12_DUO_ACTIONS,
  ...FASE12_SOLO_ACTIONS,
  ...FASE13_DUO_ACTIONS,
  ...FASE13_SOLO_ACTIONS,
};

const ACTION_META_MAP = new Map(VCLIP_ACTIONS_PLUGINS.map((p) => [p.id, p]));

export const isSittingVClipAction = (action: VClipAction): boolean => Boolean(ACTION_META_MAP.get(action)?.isSitting);
export const isMovingVClipAction = (action: VClipAction): boolean => Boolean(ACTION_META_MAP.get(action)?.isMoving);
export const isDuoOnlyVClipAction = (action: VClipAction): boolean => Boolean(ACTION_META_MAP.get(action)?.duoOnly);
export const getVClipActionMoveSpeed = (action: VClipAction): number => ACTION_META_MAP.get(action)?.moveSpeed ?? 1.55;

function resetRig(rig: VClipCharacterRig) {
  rig.hips.position.set(0, 0.88, 0); rig.hips.rotation.set(0, 0, 0);
  rig.spine.rotation.set(0, 0, 0); rig.head.rotation.set(0, 0, 0);
  rig.leftShoulder.rotation.set(0, 0, 0.08); rig.leftElbow.rotation.set(-0.12, 0, 0);
  rig.rightShoulder.rotation.set(0, 0, -0.08); rig.rightElbow.rotation.set(-0.12, 0, 0);
  rig.leftHip.rotation.set(0, 0, 0); rig.leftKnee.rotation.set(0, 0, 0);
  rig.rightHip.rotation.set(0, 0, 0); rig.rightKnee.rotation.set(0, 0, 0);
  if (rig.hairTail) rig.hairTail.rotation.set(0.14, 0, 0);
  if (rig.coatTail) rig.coatTail.rotation.set(0, 0, 0);
}

export function applyVClipCharacterPose(
  rig: VClipCharacterRig, action: VClipAction, timeSec: number,
  beatPulse01: number, phaseOffset = 0, vocalMid01 = beatPulse01, localSec?: number,
): void {
  resetRig(rig);
  const fn = ACTION_PLUGINS[action] ?? applyWalkNormal;
  fn(rig, timeSec + phaseOffset, beatPulse01, phaseOffset, vocalMid01, localSec ?? timeSec);
}
