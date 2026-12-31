import { pickFallbackMainActor, pickPlayMainCharacter, resolveTourMainActor } from '../../sim/actorModes.ts';
import { getEcoConfig } from '../../sim/edu.ts';
import { sampleColorTourCenterline } from '../../sim/colorMode/index.ts';
import { doesObjectBlockConvoy } from '../../sim/convoyOrder/index.ts';
import { sampleGarageAdventureCenterline } from '../../sim/garageMatch/index.ts';
import { computeModeTransitionCleanup, isBackgroundMoverInteraction, resolveActiveModeProfile, shouldHideBackgroundMovers } from '../../sim/modeSandbox.ts';
import { stepAmbientObjects } from './ambientObjectsStep.ts';
import { disposeCrashRaceRuntime } from './crashRaceStageStep.ts';
import { disposeEscapeRunRuntime } from './escapeRunStageStep.ts';
import { disposeTugOfWarRuntime } from './tugOfWarStageStep.ts';
import { disposeDominoChainRuntime } from './dominoChainStageStep.ts';
import { disposeSqueezeGateRuntime } from './squeezeGateStageStep.ts';
import { disposeFragileBridgeRuntime } from './fragileBridgeStageStep.ts';
import { disposeRescueTeamRuntime } from './rescueTeamStageStep.ts';
import { createDestructibleTriggers } from './destructibleTriggers.ts';
import { createPlaygroundTriggers } from './playgroundTriggers.ts';
import { triggerSmashLaunchImpl } from './smashLaunchTrigger.ts';
import type { SimulatorViewportProps } from './types.ts';
import type { ViewportSyncRefs } from './viewportApiFactory.ts';
import type { ViewportHelpers } from './viewportHelpers.ts';
import type { ViewportSceneBundle } from './viewportSceneSetup.ts';
import type { ViewportState } from './viewportState.ts';
import { createWorldPropCollision } from './worldPropCollision.ts';

export function runTickModeAndSync(
  s: ViewportSceneBundle,
  st: ViewportState,
  h: ViewportHelpers,
  syncRefs: ViewportSyncRefs & { quality: { dirty: boolean } },
  clearInputs: () => void,
  cur: SimulatorViewportProps,
  getProps: () => SimulatorViewportProps,
  dt: number,
  clockElapsed: number,
) {
  const objs = cur.objects;
  const boundsHalf = cur.terrain.size / 2;

  const guessSoundActive = Boolean(cur.guessSoundPlan && cur.mode === 'play');
  const colorTunnelActive = Boolean(cur.colorModePlan && cur.mode === 'play');
  const garageMatchActive = Boolean(cur.garageMatchPlan && cur.mode === 'play');
  const convoyOrderActive = Boolean(cur.convoyOrderPlan && cur.mode === 'play');
  const shadowQuizActive = Boolean(cur.shadowQuizPlan && cur.mode === 'play');
  const crashRaceActive = Boolean(cur.crashRacePlan && cur.mode === 'play');
  const escapeRunActive = Boolean(cur.escapeRunPlan && cur.mode === 'play');
  const tugOfWarActive = Boolean(cur.tugOfWarPlan && cur.mode === 'play');
  const dominoChainActive = Boolean(cur.dominoChainPlan && cur.mode === 'play');
  const squeezeGateActive = Boolean(cur.squeezeGatePlan && cur.mode === 'play');
  const fragileBridgeActive = Boolean(cur.fragileBridgePlan && cur.mode === 'play');
  const rescueTeamActive = Boolean(cur.rescueTeamPlan && cur.mode === 'play');
  const activeModeProfile = resolveActiveModeProfile({
    mode: cur.mode,
    paused: Boolean(cur.runSettings.paused),
    guessSoundActive,
    shadowQuizActive,
    crashRaceActive,
    escapeRunActive,
    tugOfWarActive,
    dominoChainActive,
    squeezeGateActive,
    fragileBridgeActive,
    rescueTeamActive,
    spellingActive: Boolean(cur.spelling?.active),
    quizActive: Boolean(cur.quizTargetId || cur.quizBanner),
    colorTunnelActive,
    garageMatchActive,
    convoyOrderActive,
    countingDropActive: Boolean(cur.countingDropActive),
    rescueActive: Boolean(cur.rescueModeActive),
    battleActive: Boolean(cur.battleSettings?.active),
    runActive: Boolean(cur.runSettings.active),
  });
  const modeCleanup = computeModeTransitionCleanup(st.prevModeProfileId, activeModeProfile.id);
  if (modeCleanup.changed) {
    st.prevModeProfileId = activeModeProfile.id;
    if (modeCleanup.flushTransientAudio) cur.audioEngine.flushAllTransientAudio();
    if (modeCleanup.clearTrafficAgents) st.trafficAgentMap.clear();
    if (modeCleanup.clearRunDistances) {
      st.runDistMap.clear();
      st.paintTunnelStateMap.clear();
      st.boothCooldownMap.clear();
      st.activeBoothCameraInfo = null;
    }
    if (modeCleanup.clearQuizLatch) st.quizHitSentForId = null;
    if (modeCleanup.clearCrashMemory) st.lastCrashSpot = null;
    if (modeCleanup.restoreSandboxHidden) h.restoreSandboxHiddenObjects();
    if (modeCleanup.teardownSpellingScene) h.clearSpellingScene();
    if (modeCleanup.teardownGuessSoundStage && st.guessSoundBoundSeq !== -1) {
      st.guessSoundBoundSeq = -1;
      st.guessSoundLoopTriggeredSeq = -1;
      st.guessSoundMachine = null;
      st.guessSoundCountdownVal = 0;
      s.guessSoundStage.root.visible = false;
      s.guessSoundStage.disposeActors();
      cur.onGuessSoundHud?.(null);
      h.syncAdBillboards(true);
    }
    if (modeCleanup.teardownShadowQuizStage && st.shadowQuizBoundSeq !== -1) {
      st.shadowQuizBoundSeq = -1;
      st.shadowQuizBuiltRoundIndex = -1;
      st.shadowQuizLoopTriggeredSeq = -1;
      st.shadowQuizMachine = null;
      s.shadowQuizStage.root.visible = false;
      s.shadowQuizStage.clearActor();
      cur.onShadowQuizHud?.(null);
      h.syncAdBillboards(true);
    }
    if (!colorTunnelActive && st.colorModeBoundSeq !== -1) {
      st.colorModeBoundSeq = -1;
      st.colorModeLoopTriggeredSeq = -1;
      st.colorModeMachine = null;
      s.colorTunnelStage.root.visible = false;
      s.colorTunnelStage.dispose();
      cur.onColorModeHud?.(null);
      h.syncAdBillboards(true);
    }
    if (!garageMatchActive && st.garageMatchBoundSeq !== -1) {
      st.garageMatchBoundSeq = -1;
      st.garageMatchBuiltRoundIndex = -1;
      st.garageMatchLoopTriggeredSeq = -1;
      st.garageMatchMachine = null;
      s.garageMatchStage.root.visible = false;
      s.garageMatchStage.dispose();
      cur.onGarageMatchHud?.(null);
      h.syncAdBillboards(true);
    }
    if (!convoyOrderActive && st.convoyOrderBoundSeq !== -1) {
      st.convoyOrderBoundSeq = -1;
      st.convoyOrderLoopTriggeredSeq = -1;
      st.convoyOrderPendingPraise = false;
      st.convoyOrderPraiseWaitSec = 0;
      st.convoyOrderWaitingLoop = false;
      st.convoyOrderQuietGapSec = 0;
      st.convoyOrderQuietWaitTotalSec = 0;
      st.convoyOrderMachine = null;
      s.convoyOrderStage.root.visible = false;
      s.convoyOrderStage.dispose();
      cur.onConvoyOrderHud?.(null);
      h.syncAdBillboards(true);
    }
    if (!crashRaceActive && st.crashRaceBoundSeq !== -1) {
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
      disposeCrashRaceRuntime(s.crashRaceStage, crState, cur, h.syncAdBillboards);
      st.crashRacePrevState = crState.prevState;
      st.crashRaceCurrState = crState.currState;
      st.crashRaceAccum = crState.accum;
      st.crashRaceBoundSeq = crState.boundSeq;
      st.crashRaceLastHudPushAt = crState.lastHudPushAt;
      st.crashRaceAudio = crState.audio;
      st.latestCrashRaceOverlayHud = crState.latestHud;
    }
    if (!escapeRunActive && st.escapeRunBoundSeq !== -1) {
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
      disposeEscapeRunRuntime(s.escapeRunStage, erState, cur, h.syncAdBillboards);
      st.escapeRunPrevState = erState.prevState;
      st.escapeRunCurrState = erState.currState;
      st.escapeRunAccum = erState.accum;
      st.escapeRunBoundSeq = erState.boundSeq;
      st.escapeRunLastHudPushAt = erState.lastHudPushAt;
      st.escapeRunAudio = erState.audio;
      st.latestEscapeRunOverlayHud = erState.latestHud;
      st.escapeRunFinaleHoldSec = erState.finaleHoldSec;
      st.escapeRunLoopFiredForSeq = erState.loopFiredForSeq;
    }
    if (!tugOfWarActive && st.tugOfWarBoundSeq !== -1) {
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
      disposeTugOfWarRuntime(s.tugOfWarStage, twState, cur, h.syncAdBillboards);
      st.tugOfWarCurrState = twState.currState;
      st.tugOfWarAccum = twState.accum;
      st.tugOfWarBoundSeq = twState.boundSeq;
      st.tugOfWarLastHudPushAt = twState.lastHudPushAt;
      st.tugOfWarAudio = twState.audio;
      st.latestTugOfWarOverlayHud = twState.latestHud;
      st.tugOfWarChampHoldSec = twState.champHoldSec;
      st.tugOfWarLoopFiredForSeq = twState.loopFiredForSeq;
    }
    if (!dominoChainActive && st.dominoChainBoundSeq !== -1) {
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
      disposeDominoChainRuntime(s.dominoChainStage, dcState, cur, h.syncAdBillboards);
      st.dominoChainCurrState = dcState.currState;
      st.dominoChainAccum = dcState.accum;
      st.dominoChainBoundSeq = dcState.boundSeq;
      st.dominoChainLastHudPushAt = dcState.lastHudPushAt;
      st.dominoChainAudio = dcState.audio;
      st.latestDominoChainOverlayHud = dcState.latestHud;
      st.dominoChainDoneHoldSec = dcState.doneHoldSec;
      st.dominoChainLoopFiredForSeq = dcState.loopFiredForSeq;
    }
    if (!squeezeGateActive && st.squeezeGateBoundSeq !== -1) {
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
      disposeSqueezeGateRuntime(s.squeezeGateStage, sgState, cur, h.syncAdBillboards);
      st.squeezeGateCurrState = sgState.currState;
      st.squeezeGateAccum = sgState.accum;
      st.squeezeGateBoundSeq = sgState.boundSeq;
      st.squeezeGateLastHudPushAt = sgState.lastHudPushAt;
      st.squeezeGateAudio = sgState.audio;
      st.latestSqueezeGateOverlayHud = sgState.latestHud;
      st.squeezeGateDoneHoldSec = sgState.doneHoldSec;
      st.squeezeGateLoopFiredForSeq = sgState.loopFiredForSeq;
    }
    if (!fragileBridgeActive && st.fragileBridgeBoundSeq !== -1) {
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
      disposeFragileBridgeRuntime(s.fragileBridgeStage, fbState, cur, h.syncAdBillboards);
      st.fragileBridgeCurrState = fbState.currState;
      st.fragileBridgeAccum = fbState.accum;
      st.fragileBridgeBoundSeq = fbState.boundSeq;
      st.fragileBridgeLastHudPushAt = fbState.lastHudPushAt;
      st.fragileBridgeAudio = fbState.audio;
      st.latestFragileBridgeOverlayHud = fbState.latestHud;
      st.fragileBridgeDoneHoldSec = fbState.doneHoldSec;
      st.fragileBridgeLoopFiredForSeq = fbState.loopFiredForSeq;
    }
    if (!rescueTeamActive && st.rescueTeamBoundSeq !== -1) {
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
      disposeRescueTeamRuntime(s.rescueTeamStage, rtState, cur, h.syncAdBillboards);
      st.rescueTeamCurrState = rtState.currState;
      st.rescueTeamAccum = rtState.accum;
      st.rescueTeamBoundSeq = rtState.boundSeq;
      st.rescueTeamLastHudPushAt = rtState.lastHudPushAt;
      st.rescueTeamAudio = rtState.audio;
      st.latestRescueTeamOverlayHud = rtState.latestHud;
      st.rescueTeamDoneHoldSec = rtState.doneHoldSec;
      st.rescueTeamLoopFiredForSeq = rtState.loopFiredForSeq;
    }
    if (!cur.tourMomentsPlan && st.tourMomentsBoundSeq !== -1) {
      st.tourMomentsBoundSeq = -1;
      st.tourMomentsRuntime = null;
      st.tourMomentsActivePlan = null;
      st.tourMomentsBuiltLoopCount = 0;
      st.tourMomentsLastHudSig = '';
      st.tourMomentsSpeedMult = 1;
      st.tourMomentsWashWiggle = 0;
      s.tourMomentsStage.dispose();
      st.latestTourMomentOverlayHud = null;
      cur.onTourMomentHud?.(null);
    }
    if (modeCleanup.teardownRescueState && st.lastRescueAct !== -1) {
      st.lastRescueAct = -1;
      st.rescueElapsed = 0;
      s.eduStage.rescueGroup.visible = false;
    }
  }
  cur.audioEngine.applyModeAudioPolicy(activeModeProfile.audio);

  if (shouldHideBackgroundMovers(activeModeProfile)) {
    const colorPlan = colorTunnelActive ? cur.colorModePlan : null;
    const colorPts = colorPlan ? sampleColorTourCenterline(colorPlan) : null;
    const garagePlan = garageMatchActive ? cur.garageMatchPlan : null;
    const garageRoundIdx = garagePlan ? Math.min(st.garageMatchMachine?.roundIndex ?? 0, garagePlan.rounds.length - 1) : 0;
    const garageRound = garagePlan ? garagePlan.rounds[garageRoundIdx] : null;
    const garagePts = garagePlan ? sampleGarageAdventureCenterline(garagePlan, garageRoundIdx) : null;
    const convoyPlan = convoyOrderActive ? cur.convoyOrderPlan : null;
    const sgPlan = squeezeGateActive ? cur.squeezeGatePlan : null;
    const fbPlan = fragileBridgeActive ? cur.fragileBridgePlan : null;
    const rtPlan = rescueTeamActive ? cur.rescueTeamPlan : null;
    st.rigMap.forEach((entry, id) => {
      const p = entry.meta.position;
      const blocksColorStation =
        Boolean(colorPlan && colorPts) &&
        (colorPlan!.stations.some((stPt) => Math.hypot(p.x - stPt.x, p.z - stPt.z) < 13.0) ||
          colorPts!.some((rp) => Math.hypot(p.x - rp.x, p.z - rp.z) < 8.5));
      const blocksGarageStage =
        Boolean(garageRound && garagePts) &&
        (garageRound!.bays.some((b) => Math.hypot(p.x - b.bayX, p.z - b.bayZ) < 14.0 || Math.hypot(p.x - b.inspectX, p.z - b.inspectZ) < 10.5) ||
          garagePts!.some((rp) => Math.hypot(p.x - rp.x, p.z - rp.z) < 7.8));
      const blocksConvoyPath =
        Boolean(convoyPlan) && doesObjectBlockConvoy(convoyPlan!, entry.meta.assetId, p.x, p.z);
      const blocksSqueezeGate =
        Boolean(sgPlan) &&
        (entry.meta.assetId === 'hot_air_balloon' ||
          entry.meta.assetId === 'ring_gate' ||
          entry.meta.assetId === 'domino_block' ||
          (Math.abs(p.x) < sgPlan!.corridorHalfWidth + 14 &&
            p.z > sgPlan!.startZ - 26 &&
            p.z < sgPlan!.finishZ + 20));
      const blocksFragileBridge =
        Boolean(fbPlan) &&
        (entry.meta.assetId === 'hot_air_balloon' ||
          entry.meta.assetId === 'ring_gate' ||
          entry.meta.assetId === 'domino_block' ||
          entry.meta.assetId === 'ad_billboard' ||
          entry.meta.assetId === 'branding_sign' ||
          (Math.abs(p.x) < fbPlan!.bridgeHalfWidth + 12 &&
            p.z > fbPlan!.startZ - 24 &&
            p.z < fbPlan!.finishZ + 24));
      const blocksRescueTeam =
        Boolean(rtPlan) &&
        (entry.meta.assetId === 'hot_air_balloon' ||
          entry.meta.assetId === 'ring_gate' ||
          entry.meta.assetId === 'domino_block' ||
          entry.meta.assetId === 'ad_billboard' ||
          entry.meta.assetId === 'branding_sign' ||
          (Math.abs(p.x) < rtPlan!.corridorHalfWidth + 14 &&
            p.z > rtPlan!.startZ - 28 &&
            p.z < rtPlan!.finishZ + 26));
      const crPlan = crashRaceActive ? cur.crashRacePlan : null;
      const blocksCrashRace =
        Boolean(crPlan) &&
        (entry.meta.assetId === 'hot_air_balloon' ||
          entry.meta.assetId === 'ring_gate' ||
          entry.meta.assetId === 'domino_block' ||
          entry.meta.assetId === 'ad_billboard' ||
          entry.meta.assetId === 'branding_sign' ||
          (Math.abs(p.x) < crPlan!.roadHalfWidth + 14 &&
            p.z > -48 &&
            p.z < crPlan!.finishZ + 40));
      if (!isBackgroundMoverInteraction(entry.meta.interaction) && !blocksColorStation && !blocksGarageStage && !blocksConvoyPath && !blocksSqueezeGate && !blocksFragileBridge && !blocksRescueTeam && !blocksCrashRace) return;
      if (cur.mode === 'editor' && (id === cur.selectedId || id === cur.spelling?.tourActorId)) {
        if (st.sandboxHiddenIds.has(id)) {
          st.sandboxHiddenIds.delete(id);
          entry.rig.root.visible = entry.meta.visible !== false;
          entry.shadowDisc.visible = entry.meta.visible !== false && entry.meta.assetId !== 'road_strip';
        }
        return;
      }
      st.sandboxHiddenIds.add(id);
      entry.rig.root.visible = false;
      entry.shadowDisc.visible = false;
      const ds = st.dynMap.get(id);
      if (ds && Math.abs(ds.speed) > 0.001) ds.speed = 0;
    });
  } else if (st.sandboxHiddenIds.size > 0) {
    h.restoreSandboxHiddenObjects();
  }

  if (syncRefs.quality.dirty) {
    syncRefs.quality.dirty = false;
    const eco = getEcoConfig(Boolean(cur.ecoMode), cur.quality);
    s.renderer.setPixelRatio(s.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, eco.maxPixelRatio));
    s.renderer.shadowMap.enabled = !s.isSoftwareGl && eco.shadowsEnabled;
    s.sun.castShadow = !s.isSoftwareGl && eco.shadowsEnabled;
    if (!s.isSoftwareGl && s.sun.shadow.mapSize.x !== eco.shadowMapSize) {
      s.sun.shadow.mapSize.set(eco.shadowMapSize, eco.shadowMapSize);
      s.sun.shadow.map?.dispose();
      s.sun.shadow.map = null;
    }
  }

  if (syncRefs.terrain.dirty) {
    syncRefs.terrain.dirty = false;
    h.syncTerrain(cur.terrain);
    h.syncVisual(cur.visual, cur.terrain.presetId);
    h.rebuildTracks(cur.objects, cur.selectedId);
  }
  if (syncRefs.visual.dirty) {
    syncRefs.visual.dirty = false;
    h.syncVisual(cur.visual, cur.terrain.presetId);
  }
  if (syncRefs.objects.dirty) {
    syncRefs.objects.dirty = false;
    h.syncObjects(cur.objects, cur.selectedId);
  }

  const hideGuides = Boolean(cur.liveSettings?.active) || cur.mode === 'play';
  s.vfxPools.tracksGroup.visible = !hideGuides && !cur.spelling?.active;
  if (hideGuides) {
    s.selectionRings.selectionRing.visible = false;
    s.vfxPools.brushRing.visible = false;
  }

  if (st.prevMode !== cur.mode) {
    st.prevMode = cur.mode;
    clearInputs();
    if (cur.mode === 'play') {
      s.selectionRings.selectionRing.visible = false;
      s.vfxPools.brushRing.visible = false;
      const main =
        cur.spelling?.active || cur.runSettings.active
          ? resolveTourMainActor(cur.objects, cur.spelling?.tourActorId)
          : (pickPlayMainCharacter(cur.objects) ?? pickFallbackMainActor(cur.objects));
      if (main && !st.driverCharacterId) st.activeControlId = main.id;
      s.controls.enabled = !guessSoundActive && !shadowQuizActive && !colorTunnelActive && !garageMatchActive && !convoyOrderActive && !crashRaceActive && !escapeRunActive && !tugOfWarActive && !dominoChainActive && !squeezeGateActive && !fragileBridgeActive && !rescueTeamActive && cur.cameraMode === 'orbit';
    } else {
      if (st.driverCharacterId) {
        const drv = st.rigMap.get(st.driverCharacterId);
        if (drv) {
          drv.rig.root.visible = drv.meta.visible;
          drv.shadowDisc.visible = drv.meta.visible;
        }
        st.driverCharacterId = null;
        st.boardedVehicleId = null;
      }
      s.controls.enabled = true;
      cur.audioEngine.updateEngine(false, 0, 20);
    }
  }

  st.naturalFrameTick += 1;
  stepAmbientObjects(
    { rigMap: st.rigMap, dynMap: st.dynMap, waterMesh: s.waterMesh, hashPhaseSeed: h.hashPhaseSeed, sampleWorldGround: h.sampleWorldGround, getNaturalAnimEntry: h.getNaturalAnimEntry },
    cur, objs, st.activeControlId, st.activeBiomeWaterBaseY, st.naturalFrameTick, dt, clockElapsed,
  );

  const destructibles = createDestructibleTriggers({
    rigMap: st.rigMap, treeToppleMap: st.treeToppleMap, worldBillboardSmash: st.worldBillboardSmash,
    studioPropSmash: st.studioPropSmash, neonPlanks: s.weatherNeon.neonPlanks,
    countingTowerGroup: s.eduStage.countingTowerGroup, birthdayGroup: s.birthday.birthdayGroup,
    terrainMesh: s.terrainMesh, hasCustomMap: () => Boolean(st.customMapGroup),
    getTerrainBaseHeights: () => st.terrainBaseHeights, getActiveAdModeKey: () => st.activeAdModeKey,
    getClockElapsed: () => st.clockElapsed, getProps,
    spawnBurst: s.vfxPools.spawnBurst, realisticVfx: s.realisticVfx, weaponFx: s.weaponFx, camera: s.camera,
  });

  const propCol = createWorldPropCollision({
    borderTrunks: s.perimeterTrees.borderTrunks,
    getBorderTrees: () => s.perimeterTrees.getBorderTrees(),
    neonPlanks: s.weatherNeon.neonPlanks, worldBillboardSmash: st.worldBillboardSmash,
    adBillboardEntries: st.adBillboardEntries, countingTowerGroup: s.eduStage.countingTowerGroup,
    birthdayGroup: s.birthday.birthdayGroup, studioPropSmash: st.studioPropSmash,
    rescueGroup: s.eduStage.rescueGroup, strandedRig: s.eduStage.strandedRig, rescuerRig: s.eduStage.rescuerRig,
    triggerBorderTreeTopple: destructibles.triggerBorderTreeTopple,
    triggerWorldBillboardSmash: destructibles.triggerWorldBillboardSmash,
    triggerAdBillboardSmash: destructibles.triggerAdBillboardSmash,
    triggerStudioPropSmash: destructibles.triggerStudioPropSmash,
  });

  const triggerSmashLaunch = (oid: string, nx: number, nz: number, impactSpd: number, isHeavy: boolean, triggerEdu = false) =>
    triggerSmashLaunchImpl(
      {
        rigMap: st.rigMap, smashFlyMap: st.smashFlyMap, brokenSet: st.brokenSet,
        getClockElapsed: () => st.clockElapsed, getProps, sampleWorldGround: h.sampleWorldGround,
        spawnBurst: s.vfxPools.spawnBurst, triggerPartyEffects: s.vfxPools.triggerPartyEffects,
        realisticVfx: s.realisticVfx, camera: s.camera,
      },
      objs, oid, nx, nz, impactSpd, isHeavy, triggerEdu,
    );

  const playground = createPlaygroundTriggers({
    tunnelCooldownMap: st.tunnelCooldownMap, garageCooldownMap: st.garageCooldownMap,
    trampolineCooldownMap: st.trampolineCooldownMap, wobbleBridgeMap: st.wobbleBridgeMap,
    swingGateMap: st.swingGateMap, trampolineBounceMap: st.trampolineBounceMap,
    actorAirHopMap: st.actorAirHopMap, dominoFallMap: st.dominoFallMap, squashMap: st.squashMap,
    getClockElapsed: () => st.clockElapsed, getProps,
    spawnBurst: s.vfxPools.spawnBurst, triggerPartyEffects: s.vfxPools.triggerPartyEffects,
  });

  const live = cur.liveSettings;
  if ((live ? live.autoResetDestructibles : true) && st.brokenSet.size > 0) {
    const resetAfter = Math.max(6, live?.resetIntervalSec ?? 12);
    st.brokenAtMap.forEach((brokenAt, oid) => {
      if (clockElapsed - brokenAt >= resetAfter) {
        st.brokenSet.delete(oid);
        st.brokenAtMap.delete(oid);
        const e = st.rigMap.get(oid);
        const home = st.brokenHomeMap.get(oid);
        st.brokenHomeMap.delete(oid);
        if (e) {
          if (home) {
            e.rig.root.position.set(home.x, home.y, home.z);
            e.rig.root.rotation.set(0, home.rotY, 0);
            e.rig.root.scale.setScalar(home.scale);
            e.rig.bodyGroup.rotation.set(0, 0, 0);
            e.shadowDisc.position.set(home.x, home.y + 0.04, home.z);
          }
          e.rig.root.visible = e.meta.visible;
          e.shadowDisc.visible = e.meta.visible && e.meta.assetId !== 'road_strip';
          s.vfxPools.spawnBurst(e.rig.root.position, e.meta.color, 6);
          cur.audioEngine.playPop();
        }
      }
    });
  }

  return { objs, boundsHalf, activeModeProfile, destructibles, propCol, triggerSmashLaunch, playground };
}

export type TickModeResult = ReturnType<typeof runTickModeAndSync>;
