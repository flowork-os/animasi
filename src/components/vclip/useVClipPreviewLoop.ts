import { useEffect, useRef } from 'react';
import { evaluateDirectorFrame, evaluateVClipFrameState, getVClipVisualFilterCss, type VClipProjectConfig } from '../../sim/vclip/index.ts';
import { createVClipStage, drawVClipOverlay, type VClipStageHandle } from '../../engine/vclip/index.ts';

import type { AdBillboardsConfig } from '../../sim/adBillboards.ts';

interface PreviewLoopOpts {
  glCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  ovCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  audioElRef: React.RefObject<HTMLAudioElement | null>;
  config: VClipProjectConfig;
  adConfig?: AdBillboardsConfig;
  playing: boolean;
  timeSec: number;
  previewAspect: string;
  onSyncTime: (nextSec: number) => void;
  onContextLost: (lost: boolean) => void;
}

export function useVClipPreviewLoop(opts: PreviewLoopOpts) {
  const timeRef = useRef(opts.timeSec);
  const configRef = useRef(opts.config);
  configRef.current = opts.config;
  const playingRef = useRef(opts.playing);
  const prevPlayingRef = useRef(opts.playing);
  playingRef.current = opts.playing;
  const lastPerfRef = useRef(performance.now());
  const stageRef = useRef<VClipStageHandle | null>(null);
  const renderNowRef = useRef<() => void>(() => {});
  const syncCbRef = useRef(opts.onSyncTime);
  syncCbRef.current = opts.onSyncTime;
  const lostCbRef = useRef(opts.onContextLost);
  lostCbRef.current = opts.onContextLost;

  useEffect(() => {
    const glCanvas = opts.glCanvasRef.current;
    const ovCanvas = opts.ovCanvasRef.current;
    if (!glCanvas || !ovCanvas) return;

    const stage = createVClipStage(glCanvas, glCanvas.clientWidth || 960, glCanvas.clientHeight || 540, false);
    stageRef.current = stage;

    const onLost = (e: Event) => { e.preventDefault(); lostCbRef.current(true); };
    const onRestored = () => lostCbRef.current(false);
    glCanvas.addEventListener('webglcontextlost', onLost, false);
    glCanvas.addEventListener('webglcontextrestored', onRestored, false);

    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    let lastUiSync = 0;
    let lastGlW = Math.round(glCanvas.clientWidth || 960);
    let lastGlH = Math.round(glCanvas.clientHeight || 540);
    let lastDpr = stage.isSoftwareGl ? 1 : Math.min(2, window.devicePixelRatio || 1);
    let lastOvW = ovCanvas.width;
    let lastOvH = ovCanvas.height;

    const renderOnce = (now: number) => {
      if (disposed) return;
      if (playingRef.current && !prevPlayingRef.current) lastPerfRef.current = now;
      prevPlayingRef.current = playingRef.current;
      const dt = Math.min(0.05, Math.max(0, (now - lastPerfRef.current) / 1000));
      lastPerfRef.current = now;
      const cfg = configRef.current;
      let t = timeRef.current;
      const el = opts.audioElRef.current;
      if (playingRef.current) {
        t = el && el.src && !el.paused && !el.ended ? el.currentTime : (t + dt) % Math.max(1, cfg.durationSec);
        timeRef.current = t;
        if (now - lastUiSync > 120) { lastUiSync = now; syncCbRef.current(t); }
      }
      const w = Math.max(2, Math.round(glCanvas.clientWidth || 960));
      const h = Math.max(2, Math.round(glCanvas.clientHeight || 540));
      const dpr = stage.isSoftwareGl ? 1 : Math.min(2, window.devicePixelRatio || 1);
      if (lastGlW !== w || lastGlH !== h || lastDpr !== dpr) {
        lastGlW = w; lastGlH = h; lastDpr = dpr;
        stage.resize(w, h, dpr);
      }
      if (lastOvW !== w || lastOvH !== h) {
        lastOvW = w; lastOvH = h;
        ovCanvas.width = w; ovCanvas.height = h;
      }
      const frame = evaluateVClipFrameState(cfg, t);
      const dirState = evaluateDirectorFrame(cfg, frame);
      stage.renderAt(cfg, frame);
      glCanvas.style.filter = getVClipVisualFilterCss(dirState.visualStyle, frame.segment.colorGrade);
      const ovCtx = ovCanvas.getContext('2d');
      if (ovCtx) drawVClipOverlay(ovCtx, ovCanvas.width, ovCanvas.height, cfg, frame, stage.getActiveSponsorInfo());
    };

    const scheduleNext = () => {
      if (disposed) return;
      if (stage.isSoftwareGl) {
        const gl = stage.getContext();
        if ('fenceSync' in gl && typeof gl.fenceSync === 'function') {
          const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) { if (fence) gl.deleteSync(fence); return; }
            const status = fence ? gl.getSyncParameter(fence, gl.SYNC_STATUS) : gl.SIGNALED;
            if (status === gl.SIGNALED) {
              if (fence) gl.deleteSync(fence);
              timerId = window.setTimeout(() => { renderOnce(performance.now()); scheduleNext(); }, 80);
            } else timerId = window.setTimeout(poll, 16);
          };
          timerId = window.setTimeout(poll, 16);
          return;
        }
        timerId = window.setTimeout(() => { renderOnce(performance.now()); scheduleNext(); }, 120);
      } else {
        rafId = window.requestAnimationFrame((now) => { renderOnce(now); scheduleNext(); });
      }
    };

    renderNowRef.current = () => renderOnce(performance.now());
    renderOnce(performance.now());
    scheduleNext();

    return () => {
      disposed = true;
      renderNowRef.current = () => {};
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      glCanvas.removeEventListener('webglcontextlost', onLost);
      glCanvas.removeEventListener('webglcontextrestored', onRestored);
      stage.dispose();
      stageRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (opts.adConfig && stageRef.current) stageRef.current.setAdConfig(opts.adConfig);
    renderNowRef.current();
  }, [opts.config, opts.adConfig, opts.previewAspect]);

  useEffect(() => {
    // Only sync timeSec from React when paused or on an explicit manual scrub jump (> 0.35s)
    if (!playingRef.current || Math.abs(opts.timeSec - timeRef.current) > 0.35) {
      timeRef.current = opts.timeSec;
      lastPerfRef.current = performance.now();
      renderNowRef.current();
    }
  }, [opts.timeSec]);
  return { timeRef };
}
