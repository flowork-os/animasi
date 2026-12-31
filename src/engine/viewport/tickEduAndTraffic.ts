import type * as THREE from 'three';
import { resolveTourMainActor } from '../../sim/actorModes.ts';
import type { ModeProfile } from '../../sim/modeSandbox.ts';
import { isAutonomousTrafficEligible } from '../../sim/traffic.ts';
import type { SceneObject } from '../../sim/types.ts';
import type { EngineAudioCandidate } from '../audio.ts';
import type { ModelRig } from '../models.ts';
import { stepAmbientSkyAndRoles } from './ambientSkyAndRolesStep.ts';
import { stepColorModeStage } from './colorModeStageStep.ts';
import { stepGarageMatchStage } from './garageMatchStep.ts';
import { stepConvoyOrderStage } from './convoyOrderStep.ts';
import { stepTourMomentsStage } from './tourMomentsStep.ts';
import { applyVehicleFireDamageTick, spawnCrashDebrisPool } from './fireAndCrashFx.ts';
import { stepGuessSoundStage } from './guessSoundStageStep.ts';
import { stepShadowQuizStage } from './shadowQuizStep.ts';
import { stepCrashRaceStage } from './crashRaceStageStep.ts';
import { stepEscapeRunStage } from './escapeRunStageStep.ts';
import { stepTugOfWarStage } from './tugOfWarStageStep.ts';
import { stepDominoChainStage } from './dominoChainStageStep.ts';
import { stepSqueezeGateStage } from './squeezeGateStageStep.ts';
import { stepFragileBridgeStage } from './fragileBridgeStageStep.ts';
import { stepRescueTeamStage } from './rescueTeamStageStep.ts';
import { stepLivingWorldRoam } from './livingWorldRoamStep.ts';
import { stepQuizAutoSeekFrame } from './quizAutoSeekStep.ts';
import { stepRobloxWalkPose } from './robloxWalkPoseStep.ts';
import { stepRunCollisions } from './runCollisionsStep.ts';
import { stepRunWaypoints } from './runWaypointStep.ts';
import { stepSpellingTrack } from './spellingTrackStep.ts';
import type { TickModeResult } from './tickModeAndSync.ts';
import { stepTrafficPropCollision, stepTrafficVehiclePairCollisions } from './trafficCollisionsStep.ts';
import { stepAutonomousTrafficMove } from './trafficMoveStep.ts';
import type { SimulatorViewportProps } from './types.ts';
import type { ViewportHelpers } from './viewportHelpers.ts';
import type { ViewportSceneBundle } from './viewportSceneSetup.ts';
import type { ViewportState } from './viewportState.ts';

export function runTickEduAndTraffic(
  s: ViewportSceneBundle,
  st: ViewportState,
  h: ViewportHelpers,
  cur: SimulatorViewportProps,
  getProps: () => SimulatorViewportProps,
  modeRes: TickModeResult,
  activeModeProfile: ModeProfile,
  dt: number,
  clockElapsed: number,
) {
  const { objs, boundsHalf, destructibles, propCol, triggerSmashLaunch, playground } = modeRes;

  const animateRobloxWalkPose = (rig: ModelRig, id: string, speedAbs: number, celebrating = false, isNinjaPose = false) => {
    stepRobloxWalkPose(
      {
        rigMap: st.rigMap, robloxWalkPhaseMap: st.robloxWalkPhaseMap, robloxRecoilUntilMap: st.robloxRecoilUntilMap,
        robloxPunchUntilMap: st.robloxPunchUntilMap, ninjaSlashMap: st.ninjaSlashMap, ninjaLeapMap: st.ninjaLeapMap,
        getNaturalAnimEntry: h.getNaturalAnimEntry,
      },
      rig, id, speedAbs, celebrating, isNinjaPose, st.naturalFrameTick, dt, clockElapsed,
    );
  };

  const guessSoundActiveNow = activeModeProfile.id === 'edu_guess_sound' && Boolean(cur.guessSoundPlan);
  const gsState = {
    machine: st.guessSoundMachine,
    boundSeq: st.guessSoundBoundSeq,
    loopTriggeredSeq: st.guessSoundLoopTriggeredSeq,
    lastHudPushAt: st.guessSoundLastHudPushAt,
    countdownVal: st.guessSoundCountdownVal,
  };
  const guessSoundHostCandidate = stepGuessSoundStage(
    {
      stage: s.guessSoundStage,
      camera: s.camera,
      controls: s.controls,
      camPosTarget: st.camDesired,
      camLookTarget: st.lookTarget,
      syncAdBillboards: h.syncAdBillboards,
      triggerPartyEffects: s.vfxPools.triggerPartyEffects,
      onOverlayHud: (hud) => { st.latestGuessSoundOverlayHud = hud; },
    },
    gsState,
    cur,
    guessSoundActiveNow ? (cur.guessSoundPlan ?? null) : null,
    dt,
    clockElapsed,
  );
  st.guessSoundMachine = gsState.machine;
  st.guessSoundBoundSeq = gsState.boundSeq;
  st.guessSoundLoopTriggeredSeq = gsState.loopTriggeredSeq;
  st.guessSoundLastHudPushAt = gsState.lastHudPushAt;
  st.guessSoundCountdownVal = gsState.countdownVal;

  const shadowQuizActiveNow = activeModeProfile.id === 'edu_shadow_quiz' && Boolean(cur.shadowQuizPlan);
  const sqState = {
    machine: st.shadowQuizMachine,
    boundSeq: st.shadowQuizBoundSeq,
    loopTriggeredSeq: st.shadowQuizLoopTriggeredSeq,
    lastHudPushAt: st.shadowQuizLastHudPushAt,
  };
  const shadowQuizHostCandidate = stepShadowQuizStage(
    {
      stage: s.shadowQuizStage,
      camera: s.camera,
      controls: s.controls,
      camPosTarget: st.camDesired,
      camLookTarget: st.lookTarget,
      syncAdBillboards: h.syncAdBillboards,
      triggerPartyEffects: s.vfxPools.triggerPartyEffects,
      onOverlayHud: (hud) => { st.latestShadowQuizOverlayHud = hud; },
    },
    sqState,
    cur,
    shadowQuizActiveNow ? (cur.shadowQuizPlan ?? null) : null,
    dt,
    clockElapsed,
  );
  st.shadowQuizMachine = sqState.machine;
  st.shadowQuizBoundSeq = sqState.boundSeq;
  st.shadowQuizLoopTriggeredSeq = sqState.loopTriggeredSeq;
  st.shadowQuizLastHudPushAt = sqState.lastHudPushAt;

  const colorModeActiveNow = activeModeProfile.id === 'edu_colors' && Boolean(cur.colorModePlan);
  const cmState = {
    machine: st.colorModeMachine,
    boundSeq: st.colorModeBoundSeq,
    loopTriggeredSeq: st.colorModeLoopTriggeredSeq,
    lastHudPushAt: st.colorModeLastHudPushAt,
    lastSprayAudioAt: st.colorModeLastSprayAudioAt,
  };
  const colorModeHostCandidate = stepColorModeStage(
    {
      stage: s.colorTunnelStage,
      camera: s.camera,
      controls: s.controls,
      camPosTarget: st.camDesired,
      camLookTarget: st.lookTarget,
      syncAdBillboards: h.syncAdBillboards,
      triggerPartyEffects: s.vfxPools.triggerPartyEffects,
    },
    cmState,
    cur,
    colorModeActiveNow ? (cur.colorModePlan ?? null) : null,
    dt,
    clockElapsed,
  );
  st.colorModeMachine = cmState.machine;
  st.colorModeBoundSeq = cmState.boundSeq;
  st.colorModeLoopTriggeredSeq = cmState.loopTriggeredSeq;
  st.colorModeLastHudPushAt = cmState.lastHudPushAt;
  st.colorModeLastSprayAudioAt = cmState.lastSprayAudioAt;

  const garageMatchActiveNow = activeModeProfile.id === 'edu_garage_match' && Boolean(cur.garageMatchPlan);
  const gmState = {
    machine: st.garageMatchMachine,
    boundSeq: st.garageMatchBoundSeq,
    builtRoundIndex: st.garageMatchBuiltRoundIndex,
    loopTriggeredSeq: st.garageMatchLoopTriggeredSeq,
    lastHudPushAt: st.garageMatchLastHudPushAt,
  };
  const garageMatchHostCandidate = stepGarageMatchStage(
    {
      stage: s.garageMatchStage,
      camera: s.camera,
      controls: s.controls,
      camPosTarget: st.camDesired,
      camLookTarget: st.lookTarget,
      syncAdBillboards: h.syncAdBillboards,
      triggerPartyEffects: s.vfxPools.triggerPartyEffects,
    },
    gmState,
    cur,
    garageMatchActiveNow ? (cur.garageMatchPlan ?? null) : null,
    dt,
    clockElapsed,
  );
  st.garageMatchMachine = gmState.machine;
  st.garageMatchBoundSeq = gmState.boundSeq;
  st.garageMatchBuiltRoundIndex = gmState.builtRoundIndex;
  st.garageMatchLoopTriggeredSeq = gmState.loopTriggeredSeq;
  st.garageMatchLastHudPushAt = gmState.lastHudPushAt;

  const convoyOrderActiveNow = activeModeProfile.id === 'edu_convoy_order' && Boolean(cur.convoyOrderPlan);
  const coState = {
    machine: st.convoyOrderMachine,
    boundSeq: st.convoyOrderBoundSeq,
    loopTriggeredSeq: st.convoyOrderLoopTriggeredSeq,
    lastHudPushAt: st.convoyOrderLastHudPushAt,
    pendingPraise: st.convoyOrderPendingPraise,
    praiseWaitSec: st.convoyOrderPraiseWaitSec,
    waitingLoopAfterDone: st.convoyOrderWaitingLoop,
    quietGapSec: st.convoyOrderQuietGapSec,
    quietWaitTotalSec: st.convoyOrderQuietWaitTotalSec,
  };
  const convoyOrderHostCandidate = stepConvoyOrderStage(
    {
      stage: s.convoyOrderStage,
      camera: s.camera,
      controls: s.controls,
      camPosTarget: st.camDesired,
      camLookTarget: st.lookTarget,
      syncAdBillboards: h.syncAdBillboards,
      triggerPartyEffects: s.vfxPools.triggerPartyEffects,
    },
    coState,
    cur,
    convoyOrderActiveNow ? (cur.convoyOrderPlan ?? null) : null,
    dt,
    clockElapsed,
  );
  st.convoyOrderMachine = coState.machine;
  st.convoyOrderBoundSeq = coState.boundSeq;
  st.convoyOrderLoopTriggeredSeq = coState.loopTriggeredSeq;
  st.convoyOrderLastHudPushAt = coState.lastHudPushAt;
  st.convoyOrderPendingPraise = coState.pendingPraise;
  st.convoyOrderPraiseWaitSec = coState.praiseWaitSec;
  st.convoyOrderWaitingLoop = coState.waitingLoopAfterDone;
  st.convoyOrderQuietGapSec = coState.quietGapSec;
  st.convoyOrderQuietWaitTotalSec = coState.quietWaitTotalSec;

  const crashRaceActiveNow = activeModeProfile.id === 'challenge_crash_race' && Boolean(cur.crashRacePlan);
  const crState = {
    prevState: st.crashRacePrevState,
    currState: st.crashRaceCurrState,
    accum: st.crashRaceAccum,
    boundSeq: st.crashRaceBoundSeq,
    lastHudPushAt: st.crashRaceLastHudPushAt,
    audio: st.crashRaceAudio,
    smoothFocus: st.crashRaceSmoothFocus,
    smoothLook: st.crashRaceSmoothLook,
    smSide: st.crashRaceSmSide,
    smBack: st.crashRaceSmBack,
    smHeight: st.crashRaceSmHeight,
    smLookAhead: st.crashRaceSmLookAhead,
    latestHud: st.latestCrashRaceOverlayHud,
  };
  stepCrashRaceStage(
    {
      stage: s.crashRaceStage,
      waterMesh: s.waterMesh,
      camera: s.camera,
      controls: s.controls,
      camPosTarget: st.camDesired,
      syncAdBillboards: h.syncAdBillboards,
    },
    crState,
    cur,
    crashRaceActiveNow ? (cur.crashRacePlan ?? null) : null,
    dt,
    clockElapsed,
  );
  st.crashRacePrevState = crState.prevState;
  st.crashRaceCurrState = crState.currState;
  st.crashRaceAccum = crState.accum;
  st.crashRaceBoundSeq = crState.boundSeq;
  st.crashRaceLastHudPushAt = crState.lastHudPushAt;
  st.crashRaceAudio = crState.audio;
  st.crashRaceSmSide = crState.smSide;
  st.crashRaceSmBack = crState.smBack;
  st.crashRaceSmHeight = crState.smHeight;
  st.crashRaceSmLookAhead = crState.smLookAhead;
  st.latestCrashRaceOverlayHud = crState.latestHud;

  const escapeRunActiveNow = activeModeProfile.id === 'challenge_escape_run' && Boolean(cur.escapeRunPlan);
  const erState = {
    prevState: st.escapeRunPrevState,
    currState: st.escapeRunCurrState,
    accum: st.escapeRunAccum,
    boundSeq: st.escapeRunBoundSeq,
    lastHudPushAt: st.escapeRunLastHudPushAt,
    audio: st.escapeRunAudio,
    smoothFocus: st.escapeRunSmoothFocus,
    smoothLook: st.escapeRunSmoothLook,
    latestHud: st.latestEscapeRunOverlayHud,
    finaleHoldSec: st.escapeRunFinaleHoldSec,
    loopFiredForSeq: st.escapeRunLoopFiredForSeq,
  };
  stepEscapeRunStage(
    {
      stage: s.escapeRunStage,
      waterMesh: s.waterMesh,
      camera: s.camera,
      controls: s.controls,
      camPosTarget: st.camDesired,
      syncAdBillboards: h.syncAdBillboards,
    },
    erState,
    cur,
    escapeRunActiveNow ? (cur.escapeRunPlan ?? null) : null,
    dt,
    clockElapsed,
  );
  st.escapeRunPrevState = erState.prevState;
  st.escapeRunCurrState = erState.currState;
  st.escapeRunAccum = erState.accum;
  st.escapeRunBoundSeq = erState.boundSeq;
  st.escapeRunLastHudPushAt = erState.lastHudPushAt;
  st.escapeRunAudio = erState.audio;
  st.latestEscapeRunOverlayHud = erState.latestHud;
  st.escapeRunFinaleHoldSec = erState.finaleHoldSec;
  st.escapeRunLoopFiredForSeq = erState.loopFiredForSeq;

  const tugOfWarActiveNow = activeModeProfile.id === 'challenge_tug_of_war' && Boolean(cur.tugOfWarPlan);
  const twState = {
    currState: st.tugOfWarCurrState,
    accum: st.tugOfWarAccum,
    boundSeq: st.tugOfWarBoundSeq,
    lastHudPushAt: st.tugOfWarLastHudPushAt,
    audio: st.tugOfWarAudio,
    smoothLook: st.tugOfWarSmoothLook,
    latestHud: st.latestTugOfWarOverlayHud,
    champHoldSec: st.tugOfWarChampHoldSec,
    loopFiredForSeq: st.tugOfWarLoopFiredForSeq,
  };
  stepTugOfWarStage(
    {
      stage: s.tugOfWarStage,
      waterMesh: s.waterMesh,
      camera: s.camera,
      controls: s.controls,
      camPosTarget: st.camDesired,
      syncAdBillboards: h.syncAdBillboards,
    },
    twState,
    cur,
    tugOfWarActiveNow ? (cur.tugOfWarPlan ?? null) : null,
    dt,
    clockElapsed,
  );
  st.tugOfWarCurrState = twState.currState;
  st.tugOfWarAccum = twState.accum;
  st.tugOfWarBoundSeq = twState.boundSeq;
  st.tugOfWarLastHudPushAt = twState.lastHudPushAt;
  st.tugOfWarAudio = twState.audio;
  st.latestTugOfWarOverlayHud = twState.latestHud;
  st.tugOfWarChampHoldSec = twState.champHoldSec;
  st.tugOfWarLoopFiredForSeq = twState.loopFiredForSeq;

  const dominoChainActiveNow = activeModeProfile.id === 'challenge_domino_chain' && Boolean(cur.dominoChainPlan);
  const dcState = {
    currState: st.dominoChainCurrState,
    accum: st.dominoChainAccum,
    boundSeq: st.dominoChainBoundSeq,
    lastHudPushAt: st.dominoChainLastHudPushAt,
    audio: st.dominoChainAudio,
    smoothLook: st.dominoChainSmoothLook,
    latestHud: st.latestDominoChainOverlayHud,
    doneHoldSec: st.dominoChainDoneHoldSec,
    loopFiredForSeq: st.dominoChainLoopFiredForSeq,
  };
  stepDominoChainStage(
    {
      stage: s.dominoChainStage,
      waterMesh: s.waterMesh,
      camera: s.camera,
      controls: s.controls,
      camPosTarget: st.camDesired,
      syncAdBillboards: h.syncAdBillboards,
    },
    dcState,
    cur,
    dominoChainActiveNow ? (cur.dominoChainPlan ?? null) : null,
    dt,
    clockElapsed,
  );
  st.dominoChainCurrState = dcState.currState;
  st.dominoChainAccum = dcState.accum;
  st.dominoChainBoundSeq = dcState.boundSeq;
  st.dominoChainLastHudPushAt = dcState.lastHudPushAt;
  st.dominoChainAudio = dcState.audio;
  st.latestDominoChainOverlayHud = dcState.latestHud;
  st.dominoChainDoneHoldSec = dcState.doneHoldSec;
  st.dominoChainLoopFiredForSeq = dcState.loopFiredForSeq;

  const squeezeGateActiveNow = activeModeProfile.id === 'challenge_squeeze_gate' && Boolean(cur.squeezeGatePlan);
  const sgState = {
    currState: st.squeezeGateCurrState,
    accum: st.squeezeGateAccum,
    boundSeq: st.squeezeGateBoundSeq,
    lastHudPushAt: st.squeezeGateLastHudPushAt,
    audio: st.squeezeGateAudio,
    smoothLook: st.squeezeGateSmoothLook,
    latestHud: st.latestSqueezeGateOverlayHud,
    doneHoldSec: st.squeezeGateDoneHoldSec,
    loopFiredForSeq: st.squeezeGateLoopFiredForSeq,
  };
  stepSqueezeGateStage(
    {
      stage: s.squeezeGateStage,
      waterMesh: s.waterMesh,
      camera: s.camera,
      controls: s.controls,
      camPosTarget: st.camDesired,
      syncAdBillboards: h.syncAdBillboards,
    },
    sgState,
    cur,
    squeezeGateActiveNow ? (cur.squeezeGatePlan ?? null) : null,
    dt,
    clockElapsed,
  );
  st.squeezeGateCurrState = sgState.currState;
  st.squeezeGateAccum = sgState.accum;
  st.squeezeGateBoundSeq = sgState.boundSeq;
  st.squeezeGateLastHudPushAt = sgState.lastHudPushAt;
  st.squeezeGateAudio = sgState.audio;
  st.latestSqueezeGateOverlayHud = sgState.latestHud;
  st.squeezeGateDoneHoldSec = sgState.doneHoldSec;
  st.squeezeGateLoopFiredForSeq = sgState.loopFiredForSeq;

  const fragileBridgeActiveNow = activeModeProfile.id === 'challenge_fragile_bridge' && Boolean(cur.fragileBridgePlan);
  const fbState = {
    currState: st.fragileBridgeCurrState,
    accum: st.fragileBridgeAccum,
    boundSeq: st.fragileBridgeBoundSeq,
    lastHudPushAt: st.fragileBridgeLastHudPushAt,
    audio: st.fragileBridgeAudio,
    smoothLook: st.fragileBridgeSmoothLook,
    latestHud: st.latestFragileBridgeOverlayHud,
    doneHoldSec: st.fragileBridgeDoneHoldSec,
    loopFiredForSeq: st.fragileBridgeLoopFiredForSeq,
  };
  stepFragileBridgeStage(
    {
      stage: s.fragileBridgeStage,
      waterMesh: s.waterMesh,
      camera: s.camera,
      controls: s.controls,
      camPosTarget: st.camDesired,
      syncAdBillboards: h.syncAdBillboards,
    },
    fbState,
    cur,
    fragileBridgeActiveNow ? (cur.fragileBridgePlan ?? null) : null,
    dt,
    clockElapsed,
  );
  st.fragileBridgeCurrState = fbState.currState;
  st.fragileBridgeAccum = fbState.accum;
  st.fragileBridgeBoundSeq = fbState.boundSeq;
  st.fragileBridgeLastHudPushAt = fbState.lastHudPushAt;
  st.fragileBridgeAudio = fbState.audio;
  st.latestFragileBridgeOverlayHud = fbState.latestHud;
  st.fragileBridgeDoneHoldSec = fbState.doneHoldSec;
  st.fragileBridgeLoopFiredForSeq = fbState.loopFiredForSeq;

  const rescueTeamActiveNow = activeModeProfile.id === 'challenge_rescue_team' && Boolean(cur.rescueTeamPlan);
  const rtState = {
    currState: st.rescueTeamCurrState,
    accum: st.rescueTeamAccum,
    boundSeq: st.rescueTeamBoundSeq,
    lastHudPushAt: st.rescueTeamLastHudPushAt,
    audio: st.rescueTeamAudio,
    smoothLook: st.rescueTeamSmoothLook,
    latestHud: st.latestRescueTeamOverlayHud,
    doneHoldSec: st.rescueTeamDoneHoldSec,
    loopFiredForSeq: st.rescueTeamLoopFiredForSeq,
  };
  stepRescueTeamStage(
    {
      stage: s.rescueTeamStage,
      waterMesh: s.waterMesh,
      camera: s.camera,
      controls: s.controls,
      camPosTarget: st.camDesired,
      syncAdBillboards: h.syncAdBillboards,
    },
    rtState,
    cur,
    rescueTeamActiveNow ? (cur.rescueTeamPlan ?? null) : null,
    dt,
    clockElapsed,
  );
  st.rescueTeamCurrState = rtState.currState;
  st.rescueTeamAccum = rtState.accum;
  st.rescueTeamBoundSeq = rtState.boundSeq;
  st.rescueTeamLastHudPushAt = rtState.lastHudPushAt;
  st.rescueTeamAudio = rtState.audio;
  st.latestRescueTeamOverlayHud = rtState.latestHud;
  st.rescueTeamDoneHoldSec = rtState.doneHoldSec;
  st.rescueTeamLoopFiredForSeq = rtState.loopFiredForSeq;

  const spState = {
    spellingElapsed: st.spellingElapsed, spellingSmoothYaw: st.spellingSmoothYaw, spellingYawInit: st.spellingYawInit,
    spellingLastTrailDust: st.spellingLastTrailDust, spellingLastHitCount: st.spellingLastHitCount,
    spellingCelebrated: st.spellingCelebrated, spellingLastHudEmit: st.spellingLastHudEmit,
    riderCelebrateTimer: st.riderCelebrateTimer, cameraShake: st.cameraShake,
    spellingActiveNow: false, spellingZoomFactor: 0,
    spellingFocusEntry: null as { rig: ModelRig; meta: SceneObject } | null,
    spellingEngineCandidate: null as EngineAudioCandidate | null,
    spellingPendingWordIndex: st.spellingPendingWordIndex,
    spellingDidReset: false,
  };
  if (!guessSoundActiveNow && !shadowQuizActiveNow && !colorModeActiveNow && !garageMatchActiveNow && !convoyOrderActiveNow && !crashRaceActiveNow && !escapeRunActiveNow && !tugOfWarActiveNow && !dominoChainActiveNow && !squeezeGateActiveNow && !fragileBridgeActiveNow && !rescueTeamActiveNow) {
    stepSpellingTrack(
      {
        rigMap: st.rigMap, dynMap: st.dynMap, waterMesh: s.waterMesh,
        spellingGuideArrows: st.spellingGuideArrows, spellingLetterRigs: st.spellingLetterRigs,
        spellingBlastedSet: st.spellingBlastedSet, birthdayGroup: s.birthday.birthdayGroup,
        hashPhaseSeed: h.hashPhaseSeed, sampleWorldGround: h.sampleWorldGround, animateRobloxWalkPose,
        spawnBurst: s.vfxPools.spawnBurst, getSpellingTargetRing: () => st.spellingTargetRing,
        getSpellingLayout: () => st.spellingLayout, getSpellingBuildKey: () => st.spellingBuildKey,
        getSpellingWordIdx: () => st.spellingWordIdx, getSpellingWordsCount: () => st.spellingWordsCount,
        getLatestProps: getProps, rebuildSpellingLane: h.rebuildSpellingLane,
        clearSpellingScene: h.clearSpellingScene, triggerPartyEffects: s.vfxPools.triggerPartyEffects,
        triggerGrandFireworks: s.mascot.triggerGrandFireworks,
      },
      spState, cur, objs, activeModeProfile.id, st.activeControlId, st.activeBiomeWaterBaseY, dt, clockElapsed,
    );
    st.spellingPendingWordIndex = spState.spellingPendingWordIndex;
    if (spState.spellingDidReset) {
      st.spellingElapsed = 0;
      st.spellingLastHitCount = 0;
      st.spellingCelebrated = false;
      st.spellingYawInit = false;
      st.spellingLastHudEmit = -10;
    } else {
      st.spellingElapsed = spState.spellingElapsed;
      st.spellingSmoothYaw = spState.spellingSmoothYaw;
      st.spellingYawInit = spState.spellingYawInit;
      st.spellingLastTrailDust = spState.spellingLastTrailDust;
      st.spellingLastHitCount = spState.spellingLastHitCount;
      st.spellingCelebrated = spState.spellingCelebrated;
      st.spellingLastHudEmit = spState.spellingLastHudEmit;
    }
    st.riderCelebrateTimer = spState.riderCelebrateTimer;
    st.cameraShake = spState.cameraShake;
  }

  const { spellingZoomFactor, spellingActiveNow, spellingFocusEntry, spellingEngineCandidate } = spState;
  const autoRunEngineMovers: EngineAudioCandidate[] = [];

  if (cur.runSettings.active && !st.prevRunActive) {
    st.runDistMap.clear();
    const tourObj = resolveTourMainActor(cur.objects, cur.spelling?.tourActorId);
    if (tourObj && st.rigMap.has(tourObj.id) && cur.spelling?.tourActorId) st.activeControlId = tourObj.id;
  }
  st.prevRunActive = cur.runSettings.active;

  const qState = { activeControlId: st.activeControlId, quizHitSentForId: st.quizHitSentForId };
  const quizAutoActiveNow = guessSoundActiveNow || shadowQuizActiveNow || colorModeActiveNow || garageMatchActiveNow || convoyOrderActiveNow || crashRaceActiveNow || escapeRunActiveNow || tugOfWarActiveNow || dominoChainActiveNow || squeezeGateActiveNow || fragileBridgeActiveNow || rescueTeamActiveNow
    ? false
    : stepQuizAutoSeekFrame(
        {
          rigMap: st.rigMap, dynMap: st.dynMap, knockbackMap: st.knockbackMap, waterMesh: s.waterMesh,
          hashPhaseSeed: h.hashPhaseSeed, sampleWorldGround: h.sampleWorldGround, getChassisState: h.getChassisState,
          animateRobloxWalkPose, triggerSmashLaunch, spawnBurst: s.vfxPools.spawnBurst,
          triggerPartyEffects: s.vfxPools.triggerPartyEffects,
        },
        qState, cur, objs, activeModeProfile.id, spellingActiveNow, st.activeBiomeWaterBaseY,
        boundsHalf, dt, clockElapsed, autoRunEngineMovers,
      );
  st.activeControlId = qState.activeControlId;
  st.quizHitSentForId = qState.quizHitSentForId;

  if (!guessSoundActiveNow && !shadowQuizActiveNow && !colorModeActiveNow && !garageMatchActiveNow && !convoyOrderActiveNow && !crashRaceActiveNow && !escapeRunActiveNow && !tugOfWarActiveNow && !dominoChainActiveNow && !squeezeGateActiveNow && !fragileBridgeActiveNow && !rescueTeamActiveNow && !spellingActiveNow && !quizAutoActiveNow && cur.runSettings.active && !cur.runSettings.paused) {
    const tmState = {
      runtime: st.tourMomentsRuntime,
      activePlan: st.tourMomentsActivePlan,
      builtLoopCount: st.tourMomentsBuiltLoopCount,
      boundSeq: st.tourMomentsBoundSeq,
      lastHudSig: st.tourMomentsLastHudSig,
      lastWashFxAt: st.tourMomentsLastWashFxAt,
      lastWashSoundAt: st.tourMomentsLastWashSoundAt,
      speedMult: st.tourMomentsSpeedMult,
      washWiggle: st.tourMomentsWashWiggle,
      jumpY: st.tourMomentsJumpY,
    };
    stepTourMomentsStage(
      {
        stage: s.tourMomentsStage,
        rigMap: st.rigMap,
        runDistMap: st.runDistMap,
        realisticVfx: s.realisticVfx,
        sampleWorldGround: h.sampleWorldGround,
        triggerPartyEffects: s.vfxPools.triggerPartyEffects,
        spawnBurst: s.vfxPools.spawnBurst,
        onOverlayHud: (hud) => { st.latestTourMomentOverlayHud = hud; },
      },
      tmState,
      cur,
      objs,
      cur.tourMomentsPlan ?? null,
      dt,
      clockElapsed,
    );
    st.tourMomentsRuntime = tmState.runtime;
    st.tourMomentsActivePlan = tmState.activePlan;
    st.tourMomentsBuiltLoopCount = tmState.builtLoopCount;
    st.tourMomentsBoundSeq = tmState.boundSeq;
    st.tourMomentsLastHudSig = tmState.lastHudSig;
    st.tourMomentsLastWashFxAt = tmState.lastWashFxAt;
    st.tourMomentsLastWashSoundAt = tmState.lastWashSoundAt;
    st.tourMomentsSpeedMult = tmState.speedMult;
    st.tourMomentsWashWiggle = tmState.washWiggle;
    st.tourMomentsJumpY = tmState.jumpY;

    stepRunWaypoints(
      {
        rigMap: st.rigMap, dynMap: st.dynMap, paintTunnelStateMap: st.paintTunnelStateMap,
        runSmoothSpeedMap: st.runSmoothSpeedMap, runSmoothYawMap: st.runSmoothYawMap, runDistMap: st.runDistMap,
        brokenSet: st.brokenSet, smashFlyMap: st.smashFlyMap, weaponCooldownMap: st.weaponCooldownMap,
        robloxRunTargetCooldownMap: st.robloxRunTargetCooldownMap, robloxRecoilUntilMap: st.robloxRecoilUntilMap,
        ninjaSlashMap: st.ninjaSlashMap, waterMesh: s.waterMesh, weaponFx: s.weaponFx, realisticVfx: s.realisticVfx, camera: s.camera,
        hashPhaseSeed: h.hashPhaseSeed, sampleWorldGround: h.sampleWorldGround, getChassisState: h.getChassisState,
        animateRobloxWalkPose, triggerSmashLaunch,
        tourRunnerId: cur.tourMomentsPlan?.runnerId ?? null,
        tourSpeedMult: st.tourMomentsSpeedMult,
        tourWashWiggle: st.tourMomentsWashWiggle,
        tourJumpY: st.tourMomentsJumpY,
      },
      cur, objs, st.activeBiomeWaterBaseY, dt, clockElapsed, autoRunEngineMovers,
    );
    const rcState = { gateCount: st.gateCount };
    stepRunCollisions(
      {
        rigMap: st.rigMap, brokenSet: st.brokenSet, smashFlyMap: st.smashFlyMap, treeToppleMap: st.treeToppleMap,
        gateCooldownMap: st.gateCooldownMap, ballVelMap: st.ballVelMap, ballVoiceCooldownMap: st.ballVoiceCooldownMap,
        knockbackMap: st.knockbackMap, realisticVfx: s.realisticVfx, weaponFx: s.weaponFx, camera: s.camera,
        handleColorTunnelPass: playground.handleColorTunnelPass, handleColorGaragePass: playground.handleColorGaragePass,
        handlePlaygroundInteraction: playground.handlePlaygroundInteraction, triggerTreeTopple: destructibles.triggerTreeTopple,
        triggerSmashLaunch, collideActorWithWorldProps: propCol.collideActorWithWorldProps,
        spawnBurst: s.vfxPools.spawnBurst, triggerPartyEffects: s.vfxPools.triggerPartyEffects,
      },
      rcState, cur, clockElapsed,
    );
    st.gateCount = rcState.gateCount;
  }

  const primaryVehicleId = cur.objects.find((o) => o.isMainVehicle)?.id ?? null;

  const applyVehicleFireDamage = (vid: string, deltaDmg: number) => {
    const fcState = {
      scorchIdx: st.scorchIdx, debrisIdx: st.debrisIdx, lastCrashSpot: st.lastCrashSpot,
      shockwaveTimer: st.shockwaveTimer, cameraShake: st.cameraShake, slowMoState: st.slowMoState,
    };
    applyVehicleFireDamageTick(
      {
        rigMap: st.rigMap, dynMap: st.dynMap, fireStateMap: st.fireStateMap, damageMap: st.damageMap,
        actorAirHopMap: st.actorAirHopMap, scorchPool: s.vfxPools.scorchPool, debrisPool: s.vfxPools.debrisPool,
        shockwaveMesh: s.vfxPools.shockwaveMesh, camera: s.camera, realisticVfx: s.realisticVfx,
        sampleWorldGround: h.sampleWorldGround, getClockElapsed: () => st.clockElapsed, getProps,
      },
      fcState, objs, primaryVehicleId, vid, deltaDmg,
    );
    st.scorchIdx = fcState.scorchIdx;
    st.debrisIdx = fcState.debrisIdx;
    st.lastCrashSpot = fcState.lastCrashSpot;
    st.shockwaveTimer = fcState.shockwaveTimer;
    st.cameraShake = fcState.cameraShake;
    st.slowMoState = fcState.slowMoState;
  };

  const spawnCrashDebris = (pos: THREE.Vector3, count: number, colorHex: string) => {
    const dState = { debrisIdx: st.debrisIdx };
    spawnCrashDebrisPool(s.vfxPools.debrisPool, dState, pos, count, colorHex);
    st.debrisIdx = dState.debrisIdx;
  };

  stepAmbientSkyAndRoles(
    {
      waterMesh: s.waterMesh, cloudDeckGroup: s.sky.cloudDeckGroup, nightSkyGroup: s.sky.nightSkyGroup,
      starPoints: s.sky.starPoints, auroraGroup: s.sky.auroraGroup, auroraMats: s.sky.auroraMats,
      fireflyPoints: s.sky.fireflyPoints, fireflyGeo: s.sky.fireflyGeo, fireflyCount: s.sky.fireflyCount,
      fireflyBase: s.sky.fireflyBase, primaryRoleRing: s.selectionRings.primaryRoleRing,
      secondaryRoleRing: s.selectionRings.secondaryRoleRing, rigMap: st.rigMap,
    },
    cur.mode, cur.objects, st.activeBiomeWaterBaseY, st.activeBiomeWaveAmp, clockElapsed,
  );

  const otherVehiclesMovePref = cur.runSettings.autoTraffic ?? true;
  const autoTrafficEnabled =
    activeModeProfile.world.autoTraffic && otherVehiclesMovePref && !cur.runSettings.paused &&
    (cur.mode === 'play' || cur.runSettings.active || spellingActiveNow);

  if (!otherVehiclesMovePref || !activeModeProfile.world.autoTraffic) {
    if (st.trafficAgentMap.size > 0) st.trafficAgentMap.clear();
    st.rigMap.forEach((entry, id) => {
      if (!isAutonomousTrafficEligible(entry.meta)) return;
      if (activeModeProfile.world.autoTraffic && cur.mode === 'play' && id === st.activeControlId) return;
      if (activeModeProfile.world.autoTraffic && entry.meta.isMainVehicle) return;
      const ds = st.dynMap.get(id);
      if (ds && Math.abs(ds.speed) > 0.01) ds.speed = 0;
    });
  }

  if (autoTrafficEnabled) {
    const tcDeps = {
      rigMap: st.rigMap, dynMap: st.dynMap, trafficAgentMap: st.trafficAgentMap, brokenSet: st.brokenSet,
      smashFlyMap: st.smashFlyMap, treeToppleMap: st.treeToppleMap, ballVelMap: st.ballVelMap,
      vehiclePairCrashCooldown: st.vehiclePairCrashCooldown, realisticVfx: s.realisticVfx, camera: s.camera,
      handlePlaygroundInteraction: playground.handlePlaygroundInteraction,
      triggerTreeTopple: destructibles.triggerTreeTopple, triggerSmashLaunch,
      collideActorWithWorldProps: propCol.collideActorWithWorldProps, spawnCrashDebris, applyVehicleFireDamage,
    };
    stepAutonomousTrafficMove(
      {
        rigMap: st.rigMap, dynMap: st.dynMap, trafficAgentMap: st.trafficAgentMap, fireStateMap: st.fireStateMap,
        damageMap: st.damageMap, spellingHiddenIds: st.spellingHiddenIds, waterMesh: s.waterMesh,
        hashPhaseSeed: h.hashPhaseSeed, sampleWorldGround: h.sampleWorldGround, getChassisState: h.getChassisState,
        animateRobloxWalkPose,
        onTrafficEntryMoved: spellingActiveNow ? undefined : (entry, id, prevDyn, speed) => stepTrafficPropCollision(tcDeps, entry, id, prevDyn, speed),
      },
      cur, objs, spellingActiveNow, st.spellingLayout, spellingFocusEntry,
      st.activeControlId, st.activeBiomeWaterBaseY, st.lastCrashSpot, boundsHalf, dt, clockElapsed,
    );
    if (!spellingActiveNow) {
      const tcState = { lastCrashSpot: st.lastCrashSpot, cameraShake: st.cameraShake, slowMoState: st.slowMoState };
      stepTrafficVehiclePairCollisions(tcDeps, tcState, cur, primaryVehicleId, clockElapsed);
      st.lastCrashSpot = tcState.lastCrashSpot;
      st.cameraShake = tcState.cameraShake;
      st.slowMoState = tcState.slowMoState;
    }
  }

  if (!guessSoundActiveNow && !shadowQuizActiveNow && !colorModeActiveNow && !garageMatchActiveNow && !convoyOrderActiveNow && !crashRaceActiveNow && !escapeRunActiveNow && !tugOfWarActiveNow && !dominoChainActiveNow && !squeezeGateActiveNow && !fragileBridgeActiveNow && !rescueTeamActiveNow) {
    stepLivingWorldRoam(
      {
        rigMap: st.rigMap, dynMap: st.dynMap, livingAgentMap: st.livingAgentMap, knockbackMap: st.knockbackMap,
        smashFlyMap: st.smashFlyMap, spellingHiddenIds: st.spellingHiddenIds, brokenSet: st.brokenSet,
        waterMesh: s.waterMesh, hashPhaseSeed: h.hashPhaseSeed, sampleWorldGround: h.sampleWorldGround,
        animateRobloxWalkPose,
      },
      cur, objs, spellingActiveNow, st.spellingLayout, spellingFocusEntry,
      st.activeControlId, st.activeBiomeWaterBaseY, boundsHalf, dt, clockElapsed,
    );
  }

  return {
    animateRobloxWalkPose, guessSoundActiveNow, guessSoundHostCandidate, shadowQuizActiveNow, shadowQuizHostCandidate, colorModeActiveNow, colorModeHostCandidate,
    garageMatchActiveNow, garageMatchHostCandidate,
    convoyOrderActiveNow, convoyOrderHostCandidate,
    crashRaceActiveNow,
    escapeRunActiveNow,
    tugOfWarActiveNow,
    dominoChainActiveNow,
    squeezeGateActiveNow,
    fragileBridgeActiveNow,
    rescueTeamActiveNow,
    spellingZoomFactor, spellingActiveNow, spellingFocusEntry,
    spellingEngineCandidate, autoRunEngineMovers, quizAutoActiveNow,
    primaryVehicleId, applyVehicleFireDamage,
  };
}

export type TickEduResult = ReturnType<typeof runTickEduAndTraffic>;
