import { stepSlowMoState } from '../../sim/realism.ts';
import { createKeyboardController } from './keyboardController.ts';
import { createPointerController } from './pointerController.ts';
import { createRecordOverlayHost } from './recordOverlayHost.ts';
import { createRecordingController, type RecordingControllerHandle } from './recordingController.ts';
import { runTickBattle } from './tickBattleStep.ts';
import { runTickCameraAndWorld } from './tickCameraAndWorldStep.ts';
import { runTickEduAndTraffic } from './tickEduAndTraffic.ts';
import { runTickModeAndSync } from './tickModeAndSync.ts';
import { runTickPlayerControl } from './tickPlayerControlStep.ts';
import { runTickPostAndPresent } from './tickPostAndPresentStep.ts';
import type { SimulatorViewportHandle, SimulatorViewportProps } from './types.ts';
import { createViewportApi, type ViewportSyncRefs } from './viewportApiFactory.ts';
import { createViewportHelpers } from './viewportHelpers.ts';
import { createViewportScene } from './viewportSceneSetup.ts';
import { createViewportState } from './viewportState.ts';

export interface MountViewportParams {
  container: HTMLDivElement;
  getProps: () => SimulatorViewportProps;
  setApi: (api: SimulatorViewportHandle | null) => void;
  syncRefs: ViewportSyncRefs & { quality: { dirty: boolean } };
  onFirstFrame?: () => void;
  onContextLostChange?: (lost: boolean) => void;
}

export function mountViewportEngine({
  container,
  getProps,
  setApi,
  syncRefs,
  onFirstFrame,
  onContextLostChange,
}: MountViewportParams): () => void {
  let recordingController: RecordingControllerHandle | null = null;
  let apiRef: SimulatorViewportHandle | null = null;
  const s = createViewportScene(container, getProps, () => recordingController);
  const initProps = getProps();
  const st = createViewportState(initProps.terrain, initProps.mode, initProps.runSettings.active, s.eduStage.initialCountingState);

  s.controls.addEventListener('start', () => { st.adZoomOrbitDragging = true; });
  s.controls.addEventListener('end', () => { st.adZoomOrbitDragging = false; });

  const h = createViewportHelpers(s, st, getProps, () => recordingController, () => { syncRefs.objects.dirty = true; });

  const { drawAllRecordOverlays } = createRecordOverlayHost(
    getProps,
    () => st.latestBattleOverlayHud,
    () => st.latestGuessSoundOverlayHud,
    () => st.latestShadowQuizOverlayHud,
    () => st.latestTourMomentOverlayHud,
    () => st.latestCrashRaceOverlayHud,
    () => st.latestEscapeRunOverlayHud,
    () => st.latestTugOfWarOverlayHud,
    () => st.latestDominoChainOverlayHud,
    () => st.latestSqueezeGateOverlayHud,
    () => st.latestFragileBridgeOverlayHud,
    () => st.latestRescueTeamOverlayHud,
  );
  recordingController = createRecordingController({
    renderer: s.renderer, scene: s.scene, camera: s.camera, canvas: s.canvas,
    isSoftwareGl: s.isSoftwareGl, getProps, drawAllRecordOverlays,
    onBattleHookRearm: () => {
      const p = getProps();
      if (p.battleSettings?.active && p.battleSettings.openingHook !== false) {
        st.battleHookDone = false;
        st.battleHookTriggerAt = st.clockElapsed - st.battleStartElapsed + 0.25;
      }
    },
  });

  const keyboardCtrl = createKeyboardController({
    getProps, getApi: () => apiRef, getActiveControlId: () => st.activeControlId, rigMap: st.rigMap,
  });
  const pointerCtrl = createPointerController({
    canvas: s.canvas, camera: s.camera, controls: s.controls, terrainMesh: s.terrainMesh,
    brushRing: s.vfxPools.brushRing, selectionRing: s.selectionRings.selectionRing,
    rigMap: st.rigMap, runDistMap: st.runDistMap, getActiveControlId: () => st.activeControlId,
    getProps, getApi: () => apiRef,
  });

  apiRef = createViewportApi(container, s, st, h, syncRefs, getProps, () => recordingController);
  setApi(apiRef);

  h.syncTerrain(initProps.terrain);
  h.syncVisual(initProps.visual, initProps.terrain.presetId);
  h.syncObjects(initProps.objects, initProps.selectedId);

  const gl = s.renderer.getContext() as WebGL2RenderingContext | null;
  let firstFrameSent = false;
  let contextLost = false;
  const notifyFirstFrame = () => {
    if (firstFrameSent || st.disposed) return;
    firstFrameSent = true;
    onFirstFrame?.();
  };

  try {
    s.renderer.render(s.scene, s.camera);
    notifyFirstFrame();
  } catch (err) {
    console.error('[Viewport initial render error]', err);
  }

  const afterDraw = (next: () => void) => {
    if (st.disposed) return;
    if (!s.isSoftwareGl) {
      st.rafId = requestAnimationFrame(next);
      return;
    }
    if (!gl || typeof gl.fenceSync !== 'function' || contextLost || gl.isContextLost?.()) {
      st.timerId = window.setTimeout(next, 120);
      return;
    }
    let sync: WebGLSync | null = null;
    try {
      sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
    } catch {
      st.timerId = window.setTimeout(next, 120);
      return;
    }
    let polls = 0;
    const MAX_POLLS = 30;
    const poll = () => {
      if (st.disposed) {
        if (sync) { try { gl.deleteSync(sync); } catch { /* ignore */ } }
        return;
      }
      polls++;
      let signaled = !sync || polls >= MAX_POLLS || contextLost || Boolean(gl.isContextLost?.());
      if (!signaled && sync) {
        try {
          signaled = gl.getSyncParameter(sync, gl.SYNC_STATUS) === gl.SIGNALED;
        } catch {
          signaled = true;
        }
      }
      if (signaled) {
        if (sync) { try { gl.deleteSync(sync); } catch { /* ignore */ } }
        st.timerId = window.setTimeout(next, 80);
      } else {
        st.timerId = window.setTimeout(poll, 8);
      }
    };
    poll();
  };

  const tick = () => {
    if (st.disposed) return;
    const now = performance.now();
    const rawDt = (now - st.lastTime) / 1000;
    st.lastTime = now;
    const baseDt = Math.min(0.05, Math.max(0.001, rawDt));
    st.slowMoState = stepSlowMoState(st.slowMoState, baseDt);
    const dt = baseDt * st.slowMoState.timeScale;
    st.clockElapsed += dt;
    st.frameCount++;
    st.fpsTimer += rawDt;
    if (st.fpsTimer >= 0.6) {
      st.currentFps = Math.round(st.frameCount / st.fpsTimer);
      st.frameCount = 0;
      st.fpsTimer = 0;
    }
    if (contextLost || gl?.isContextLost?.()) {
      st.timerId = window.setTimeout(tick, 250);
      return;
    }
    try {
      const cur = getProps();
      const modeRes = runTickModeAndSync(s, st, h, syncRefs, keyboardCtrl.clearInputs, cur, getProps, dt, st.clockElapsed);
      const eduRes = runTickEduAndTraffic(s, st, h, cur, getProps, modeRes, modeRes.activeModeProfile, dt, st.clockElapsed);
      const battleRes = runTickBattle(s, st, h, cur, modeRes, eduRes, dt, st.clockElapsed);
      const playerRes = runTickPlayerControl(s, st, h, keyboardCtrl, cur, modeRes, eduRes, battleRes, dt, st.clockElapsed);
      runTickCameraAndWorld(s, st, h, () => pointerCtrl.isDraggingObject() || pointerCtrl.isBrushingTerrain(), cur, modeRes, eduRes, battleRes, playerRes, dt, st.clockElapsed);
      runTickPostAndPresent(s, st, h, recordingController, drawAllRecordOverlays, cur, modeRes, eduRes, playerRes, dt, st.clockElapsed, now);
      notifyFirstFrame();
    } catch (err) {
      console.error('[Viewport tick error]', err);
      if (!firstFrameSent) {
        try {
          s.renderer.render(s.scene, s.camera);
          notifyFirstFrame();
        } catch { /* ignore fallback render error */ }
      }
    } finally {
      afterDraw(tick);
    }
  };

  if (s.isSoftwareGl) {
    st.timerId = window.setTimeout(tick, 16);
  } else {
    st.rafId = requestAnimationFrame(tick);
  }

  const ro = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const w = Math.max(1, entry.contentRect.width);
      const hPx = Math.max(1, entry.contentRect.height);
      s.camera.aspect = w / hPx;
      s.camera.updateProjectionMatrix();
      s.renderer.setSize(w, hPx);
    }
  });
  ro.observe(container);

  const onContextLost = (e: Event) => {
    e.preventDefault();
    contextLost = true;
    onContextLostChange?.(true);
    console.warn('[Viewport] WebGL context lost — waiting for restore');
  };
  const onContextRestored = () => {
    contextLost = false;
    onContextLostChange?.(false);
    syncRefs.terrain.dirty = true;
    syncRefs.visual.dirty = true;
    syncRefs.objects.dirty = true;
  };
  s.canvas.addEventListener('webglcontextlost', onContextLost);
  s.canvas.addEventListener('webglcontextrestored', onContextRestored);

  return () => {
    st.disposed = true;
    cancelAnimationFrame(st.rafId);
    clearTimeout(st.timerId);
    ro.disconnect();
    pointerCtrl.dispose();
    s.canvas.removeEventListener('webglcontextlost', onContextLost);
    s.canvas.removeEventListener('webglcontextrestored', onContextRestored);
    keyboardCtrl.dispose();
    s.controls.dispose();
    s.terrainGeo.dispose();
    s.terrainMat.dispose();
    s.terrainTex.map.dispose();
    s.terrainTex.bumpMap.dispose();
    s.selectionRings.contactShadowTex.dispose();
    s.waypointTexCache.dispose();
    s.realisticVfx.dispose();
    s.weaponFx.dispose();
    s.sniperSightGeo.dispose();
    s.sniperSightMat.dispose();
    s.vfxPools.scorchTex.dispose();
    s.vfxPools.skidTex.dispose();
    s.vfxPools.shockwaveTex.dispose();
    s.vfxPools.rainStreakTex.dispose();
    s.vfxPools.softSnowTex.dispose();
    s.weatherNeon.neonPlanks.dispose();
    s.colorTunnelStage.dispose();
    s.garageMatchStage.dispose();
    s.shadowQuizStage.dispose();
    st.crashRaceAudio?.dispose();
    st.crashRaceAudio = null;
    s.crashRaceStage.dispose();
    st.escapeRunAudio?.dispose();
    st.escapeRunAudio = null;
    s.escapeRunStage.dispose();
    st.tugOfWarAudio?.dispose();
    st.tugOfWarAudio = null;
    s.tugOfWarStage.dispose();
    st.dominoChainAudio?.dispose();
    st.dominoChainAudio = null;
    s.dominoChainStage.dispose();
    st.squeezeGateAudio?.dispose();
    st.squeezeGateAudio = null;
    s.squeezeGateStage.dispose();
    st.fragileBridgeAudio?.dispose();
    st.fragileBridgeAudio = null;
    s.fragileBridgeStage.dispose();
    st.rescueTeamAudio?.dispose();
    st.rescueTeamAudio = null;
    s.rescueTeamStage.dispose();
    h.clearAdBillboards();
    s.renderer.dispose();
    setApi(null);
  };
}
