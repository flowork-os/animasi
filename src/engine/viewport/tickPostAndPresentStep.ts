import { computeCoverCrop } from '../../sim/pluggable.ts';
import { computeSpatialGain } from '../../sim/spatialAudio.ts';
import { resolveActiveEngineAudio } from '../audio.ts';
import { stepBirthdayMascotAndFireworks } from './birthdayAndMascotStep.ts';
import { stepCartoonEyesAndSquash } from './cartoonEyesAndSquashStep.ts';
import { stepEduStages } from './eduStagesStep.ts';
import { stepFrameOverlays } from './frameOverlaysStep.ts';
import { emitHudTelemetry } from './hudTelemetryStep.ts';
import type { RecordingControllerHandle } from './recordingController.ts';
import type { TickEduResult } from './tickEduAndTraffic.ts';
import type { TickModeResult } from './tickModeAndSync.ts';
import type { TickPlayerResult } from './tickPlayerControlStep.ts';
import type { SimulatorViewportProps } from './types.ts';
import type { ViewportHelpers } from './viewportHelpers.ts';
import type { ViewportSceneBundle } from './viewportSceneSetup.ts';
import type { ViewportState } from './viewportState.ts';
import { stepWeatherAndNeon } from './weatherAndNeonStep.ts';

export function runTickPostAndPresent(
  s: ViewportSceneBundle,
  st: ViewportState,
  h: ViewportHelpers,
  recordingController: RecordingControllerHandle | null,
  drawAllRecordOverlays: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  cur: SimulatorViewportProps,
  modeRes: TickModeResult,
  eduRes: TickEduResult,
  playerRes: TickPlayerResult,
  dt: number,
  clockElapsed: number,
  now: number,
) {
  const { objs, activeModeProfile } = modeRes;
  const { spellingActiveNow, spellingFocusEntry, spellingEngineCandidate, autoRunEngineMovers } = eduRes;
  const { activeEntry, canEnterName, canExitName, canHitch, isHitched, manualEngineCandidate } = playerRes;

  st.layerReplayElapsed = stepFrameOverlays(
    {
      ghostsGroup: s.vfxPools.ghostsGroup, ghostRigs: st.ghostRigs, particles: s.vfxPools.particles,
      bubbles: s.vfxPools.bubbles, partyState: s.vfxPools.partyState, rainbowMats: s.vfxPools.rainbowMats,
      rainbowGroup: s.vfxPools.rainbowGroup, rigMap: st.rigMap, quizBeaconGroup: s.selectionRings.quizBeaconGroup,
      quizRing: s.selectionRings.quizRing, quizDiamond: s.selectionRings.quizDiamond,
    },
    cur.recordedLayers, cur.mode, cur.quizTargetId, st.layerReplayElapsed, dt, clockElapsed,
  );

  stepCartoonEyesAndSquash(
    st.rigMap, s.eduStage.eyeRigMap, s.eduStage.attachCartoonEyes, st.squashMap, st.damageMap,
    Boolean(cur.cartoonEyes), Boolean(cur.hornPressed), st.activeControlId, dt, clockElapsed,
  );

  const wantCount = activeModeProfile.id === 'edu_counting_drop';
  const wantRescue = activeModeProfile.id === 'edu_rescue';
  stepEduStages(
    {
      countingTowerGroup: s.eduStage.countingTowerGroup, countingBalls: s.eduStage.countingBalls,
      studioPropSmash: st.studioPropSmash, rescueGroup: s.eduStage.rescueGroup,
      strandedRig: s.eduStage.strandedRig, rescuerRig: s.eduStage.rescuerRig,
      rescueBeacon: s.eduStage.rescueBeacon, winchLine: s.eduStage.winchLine,
      sampleWorldGround: h.sampleWorldGround, triggerPartyEffects: s.vfxPools.triggerPartyEffects,
    },
    st, cur, objs, wantCount, wantRescue, dt, clockElapsed,
  );

  if (!eduRes.guessSoundActiveNow && s.guessSoundStage.root.visible) {
    s.guessSoundStage.root.visible = false;
  }
  if (!eduRes.shadowQuizActiveNow && s.shadowQuizStage.root.visible) {
    s.shadowQuizStage.root.visible = false;
  }
  if (!eduRes.colorModeActiveNow && s.colorTunnelStage.root.visible) {
    s.colorTunnelStage.root.visible = false;
  }
  if (!eduRes.garageMatchActiveNow && s.garageMatchStage.root.visible) {
    s.garageMatchStage.root.visible = false;
  }
  if (!eduRes.convoyOrderActiveNow && s.convoyOrderStage.root.visible) {
    s.convoyOrderStage.root.visible = false;
  }
  if (!eduRes.crashRaceActiveNow && s.crashRaceStage.root.visible) {
    s.crashRaceStage.root.visible = false;
  }
  if (!eduRes.escapeRunActiveNow && s.escapeRunStage.root.visible) {
    s.escapeRunStage.root.visible = false;
  }
  if (!eduRes.tugOfWarActiveNow && s.tugOfWarStage.root.visible) {
    s.tugOfWarStage.root.visible = false;
  }
  if (!eduRes.dominoChainActiveNow && s.dominoChainStage.root.visible) {
    s.dominoChainStage.root.visible = false;
  }
  if (!eduRes.squeezeGateActiveNow && s.squeezeGateStage.root.visible) {
    s.squeezeGateStage.root.visible = false;
  }
  if (!eduRes.fragileBridgeActiveNow && s.fragileBridgeStage.root.visible) {
    s.fragileBridgeStage.root.visible = false;
  }
  if (!eduRes.rescueTeamActiveNow && s.rescueTeamStage.root.visible) {
    s.rescueTeamStage.root.visible = false;
  }
  if ((!cur.tourMomentsPlan || cur.mode !== 'play' || !cur.runSettings.active) && s.tourMomentsStage.root.visible) {
    s.tourMomentsStage.root.visible = false;
  }

  const engDecision = resolveActiveEngineAudio({
    mode: activeModeProfile.audio.engine ? cur.mode : 'editor',
    paused: Boolean(cur.runSettings.paused) || !activeModeProfile.audio.engine,
    guessSoundActive: eduRes.guessSoundActiveNow || eduRes.shadowQuizActiveNow,
    guessSoundHost: eduRes.guessSoundHostCandidate ?? eduRes.shadowQuizHostCandidate,
    colorTunnelActive: eduRes.colorModeActiveNow,
    colorTunnelHost: eduRes.colorModeHostCandidate,
    garageMatchActive: eduRes.garageMatchActiveNow,
    garageMatchHost: eduRes.garageMatchHostCandidate,
    convoyOrderActive: eduRes.convoyOrderActiveNow,
    convoyOrderHost: eduRes.convoyOrderHostCandidate,
    spellingActive: spellingActiveNow,
    spellingRunner: spellingEngineCandidate,
    rescueActive: wantRescue,
    rescueActIndex: st.lastRescueAct >= 0 ? st.lastRescueAct : 0,
    runActive: Boolean(cur.runSettings.active) || eduRes.quizAutoActiveNow,
    autoRunMovers: autoRunEngineMovers,
    manualVehicle: manualEngineCandidate,
  });
  if (eduRes.crashRaceActiveNow || eduRes.escapeRunActiveNow || eduRes.tugOfWarActiveNow || eduRes.dominoChainActiveNow || eduRes.squeezeGateActiveNow || eduRes.fragileBridgeActiveNow || eduRes.rescueTeamActiveNow) {
    cur.audioEngine.updateEngine(false, 0, 20, 0);
  } else {
    cur.audioEngine.setEngineAsset(engDecision.assetId, engDecision.soundClass);
    const engWorldPos = engDecision.worldPos ?? (activeEntry ? activeEntry.rig.root.position : null);
    const engDistScale =
      engDecision.distanceScale !== undefined
        ? engDecision.distanceScale
        : engWorldPos
          ? computeSpatialGain(s.camera.position, engWorldPos, 'engine')
          : 1;
    cur.audioEngine.updateEngine(engDecision.active, engDecision.speedAbs, engDecision.maxSpeed, engDistScale);
  }

  stepBirthdayMascotAndFireworks(
    {
      birthdayGroup: s.birthday.birthdayGroup, cakeRig: s.birthday.cakeRig, topperGroup: s.birthday.topperGroup,
      redrawBirthdayCakeText: s.birthday.redrawBirthdayCakeText, partyBalloons: s.birthday.partyBalloons,
      studioPropSmash: st.studioPropSmash, camera: s.camera, riderGroup: s.mascot.riderGroup,
      riderHead: s.mascot.riderHead, partyHatGroup: s.mascot.partyHatGroup,
      leftArmPivot: s.mascot.leftArmPivot, rightArmPivot: s.mascot.rightArmPivot,
      fireworks: s.mascot.fireworks, queuedFireworks: s.mascot.queuedFireworks,
      launchFireworkBurst: s.mascot.launchFireworkBurst, sampleWorldGround: h.sampleWorldGround,
    },
    st, cur, objs, st.spellingLayout, spellingFocusEntry ?? activeEntry, dt, clockElapsed,
  );

  stepWeatherAndNeon(
    {
      scene: s.scene, sun: s.sun, hemi: s.hemi, weatherCount: s.weatherNeon.WEATHER_COUNT,
      weatherSpeeds: s.weatherNeon.weatherSpeeds, weatherGeo: s.weatherNeon.weatherGeo,
      weatherMat: s.weatherNeon.weatherMat, weatherPoints: s.weatherNeon.weatherPoints,
      rainStreakTex: s.vfxPools.rainStreakTex, softSnowTex: s.vfxPools.softSnowTex,
      neonStageLight: s.weatherNeon.neonStageLight, neonPlanks: s.weatherNeon.neonPlanks,
      adBillboardEntries: st.adBillboardEntries, syncVisual: h.syncVisual, syncAdBillboards: h.syncAdBillboards,
    },
    st, cur, st.spellingLayout, dt, clockElapsed,
  );

  const focus = cur.mode === 'play' && activeEntry ? activeEntry.rig.root.position : s.controls.target;
  s.sun.target.position.set(focus.x, 0, focus.z);

  s.renderer.render(s.scene, s.camera);

  const recState = recordingController?.getState();
  if (recState?.mediaRecorder && recState.mediaRecorder.state === 'recording' && recState.recordCtx && recState.recordCanvas) {
    const crop = computeCoverCrop(s.canvas.width, s.canvas.height, recState.recordCanvas.width, recState.recordCanvas.height);
    recState.recordCtx.drawImage(s.canvas, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, recState.recordCanvas.width, recState.recordCanvas.height);
    drawAllRecordOverlays(recState.recordCtx, recState.recordCanvas.width, recState.recordCanvas.height);
  }

  if (now - st.lastHudEmit > 100) {
    st.lastHudEmit = now;
    emitHudTelemetry(
      { dynMap: st.dynMap, brokenSet: st.brokenSet, damageMap: st.damageMap, vehicleDirtMap: st.vehicleDirtMap, weaponCooldownMap: st.weaponCooldownMap, sampleWorldGround: h.sampleWorldGround },
      cur, objs,
      { activeEntry, canEnterName, canExitName, driverCharacterId: st.driverCharacterId, canHitch, isHitched, gateCount: st.gateCount, currentFps: st.currentFps, clockElapsed },
    );
  }
}
