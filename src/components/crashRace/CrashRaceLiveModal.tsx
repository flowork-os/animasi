import { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import * as THREE from 'three';
import {
  buildCrashRaceHudSnapshot,
  buildCrashRacePlan,
  createCrashRaceState,
  interpolateCrashRaceState,
  stepCrashRace,
  type CrashEvent,
} from '../../sim/crashRace/index.ts';
import { loadAdBillboardsConfig } from '../../engine/adMediaStore.ts';
import { createCrashRaceAudio, type CrashRaceAudioController } from '../../engine/crashRaceAudio.ts';
import { createCrashRaceStage } from '../../engine/crashRace3d.ts';
import { computeSafeCrashTrackBaseY } from '../../engine/crashRaceTrackBuilder.ts';
import { drawStudioOverlaysOnCanvas } from '../../engine/recordOverlays.ts';
import { createOfflineWorld } from '../../engine/videoGen/worldScene.ts';
import { resolveOfflineMapPreset } from '../../engine/videoGen/pathMath.ts';

interface CrashRaceLiveModalProps {
  open: boolean;
  mapId: string;
  heroAssetId: string;
  aspect: '16:9' | '9:16';
  lang: 'id' | 'en';
  onClose: () => void;
}

const FIXED_DT = 1 / 60;

export function CrashRaceLiveModal({
  open,
  mapId,
  heroAssetId,
  aspect,
  lang,
  onClose,
}: CrashRaceLiveModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<CrashRaceAudioController | null>(null);
  const [runKey, setRunKey] = useState(0);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;

  useEffect(() => {
    audioRef.current?.setPaused(paused);
  }, [paused]);

  useEffect(() => {
    audioRef.current?.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    const isPortrait = aspect === '9:16';
    const w = isPortrait ? 540 : 960;
    const h = isPortrait ? 960 : 540;
    const canvas = canvasRef.current;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const seed = (Date.now() & 0xfffffff) || 2026;
    const presetId = resolveOfflineMapPreset(mapId, seed);
    const world = createOfflineWorld(presetId, w, h);
    const stage = createCrashRaceStage();
    world.scene.add(stage.root);

    const plan = buildCrashRacePlan({
      seed,
      mapId: presetId,
      heroAssetId,
      lang,
      durationSec: 50,
    });
    const resolvedHero = plan.racers[0]?.assetId ?? 'supercar_svj';
    const audio = createCrashRaceAudio(resolvedHero);
    audio.setMuted(muted);
    audio.setPaused(pausedRef.current);
    audioRef.current = audio;

    const minWaterY = world.waterMesh.visible ? world.waterMesh.position.y : -999;
    const baseY = computeSafeCrashTrackBaseY(world.terrain, plan, minWaterY);
    const adCfg = loadAdBillboardsConfig();
    const adItems = adCfg.enabled ? adCfg.items : [];
    stage.populate(plan, baseY, world.terrain, adItems);

    let prevState = createCrashRaceState(plan);
    let currState = prevState;
    let accum = 0;
    let pendingEvents: CrashEvent[] = [];

    const smoothFocus = new THREE.Vector3(0, baseY + 1, 0);
    const smoothLook = new THREE.Vector3(0, baseY + 2, 10);
    const desiredCam = new THREE.Vector3(0, baseY + 10, -18);
    let smSide = isPortrait ? 5.2 : 8.2;
    let smBack = isPortrait ? 19.0 : 17.5;
    let smHeight = isPortrait ? 10.2 : 7.8;
    let smLookAhead = 11.5;

    world.camera.position.copy(desiredCam);
    world.camera.lookAt(smoothLook);

    let rafId = 0;
    let lastMs = performance.now();

    const tick = (nowMs: number) => {
      rafId = requestAnimationFrame(tick);
      const frameDt = Math.min(0.05, Math.max(0.001, (nowMs - lastMs) / 1000));
      lastMs = nowMs;

      if (!pausedRef.current) {
        accum = Math.min(accum + frameDt, FIXED_DT * 4);
        while (accum >= FIXED_DT) {
          prevState = currState;
          const stepped = stepCrashRace(currState, plan, FIXED_DT);
          currState = stepped.state;
          if (stepped.events.length > 0) pendingEvents.push(...stepped.events);
          accum -= FIXED_DT;
        }
        const alpha = accum / FIXED_DT;
        const renderState = interpolateCrashRaceState(prevState, currState, alpha);
        const focus = stage.applyState(renderState, pendingEvents, frameDt);
        const hero = currState.racers[0];
        audio.updateEngine(hero?.speed ?? 0, currState.timeScale, currState.phase === 'racing' || currState.phase === 'crash_slowmo');
        if (pendingEvents.length > 0) {
          audio.handleEvents(pendingEvents, lang);
          pendingEvents = [];
        }

        const isSlowMo = renderState.timeScale < 0.85;
        const k = 1 - Math.exp(-5.0 * frameDt);
        const fk = 1 - Math.exp(-6.5 * frameDt);
        smSide += ((isSlowMo ? 10.5 : (isPortrait ? 5.2 : 8.2)) - smSide) * k;
        smBack += ((isSlowMo ? 12.0 : (isPortrait ? 19.0 : 17.5)) - smBack) * k;
        smHeight += ((isSlowMo ? 5.0 : (isPortrait ? 10.2 : 7.8)) - smHeight) * k;
        smLookAhead += ((isSlowMo ? 1.5 : 11.5) - smLookAhead) * k;

        smoothFocus.x += (focus.x - smoothFocus.x) * fk;
        smoothFocus.y += (focus.y - smoothFocus.y) * fk;
        smoothFocus.z += (focus.z - smoothFocus.z) * fk;

        const t = renderState.elapsedSec;
        const shake = renderState.cameraShake * 0.45;
        desiredCam.set(
          smoothFocus.x + Math.sin(t * 0.22) * smSide + Math.sin(t * 48) * shake,
          smoothFocus.y + smHeight + Math.cos(t * 41) * shake,
          smoothFocus.z - smBack,
        );
        world.camera.position.lerp(desiredCam, 1 - Math.exp(-7.5 * frameDt));
        smoothLook.set(smoothFocus.x, smoothFocus.y + 1.8, smoothFocus.z + smLookAhead);
        world.camera.lookAt(smoothLook);
      }

      world.renderer.render(world.scene, world.camera);
      ctx.drawImage(world.renderer.domElement, 0, 0, w, h);
      drawStudioOverlaysOnCanvas(ctx, w, h, {
        isPortrait,
        spellingActive: false,
        spellingHud: null,
        birthdayActive: false,
        birthdayBannerText: '',
        birthdayFinale: null,
        driverCtaMsg: null,
        rescueSubtitle: null,
        eduPopup: null,
        quizBanner: null,
        crashRaceHud: buildCrashRaceHudSnapshot(plan, currState),
      });
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      audio.dispose();
      audioRef.current = null;
      stage.dispose();
      world.dispose();
    };
  }, [open, mapId, heroAssetId, aspect, lang, runKey]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Live Stunt Crash Race"
    >
      <div className="flex items-center justify-between w-full max-w-4xl mb-2 text-slate-100">
        <div className="flex items-center gap-2">
          <span className="text-sm font-black tracking-wide text-amber-400">STUNT CRASH RACE · LIVE</span>
          <span className="text-[11px] text-slate-400 uppercase">{aspect} · {mapId}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Aktifkan suara' : 'Bisukan suara'}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold cursor-pointer"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
            <span>{muted ? 'Bisu' : 'Suara'}</span>
          </button>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{paused ? 'Lanjut' : 'Jeda'}</span>
          </button>
          <button
            type="button"
            onClick={() => { setPaused(false); setRunKey((k) => k + 1); }}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Balap Ulang</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Crash Race"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        className={`rounded-xl border border-slate-600/60 shadow-2xl bg-black ${
          aspect === '9:16' ? 'max-h-[82vh] w-auto' : 'w-full max-w-4xl h-auto max-h-[80vh]'
        }`}
      />
    </div>
  );
}
