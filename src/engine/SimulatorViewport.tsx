import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { mountViewportEngine } from './viewport/mountViewportEngine.ts';
import type { SimulatorViewportHandle, SimulatorViewportProps } from './viewport/types.ts';

export type { SimulatorViewportHandle, SimulatorViewportProps };

export const SimulatorViewport = forwardRef<SimulatorViewportHandle, SimulatorViewportProps>(
  function SimulatorViewport(props, ref) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const propsRef = useRef(props);
    propsRef.current = props;

    const sceneApiRef = useRef<SimulatorViewportHandle | null>(null);
    const [ready, setReady] = useState(false);
    const [initError, setInitError] = useState<string | null>(null);
    const [contextLost, setContextLost] = useState(false);
    const [retrySeq, setRetrySeq] = useState(0);

    useImperativeHandle(ref, () => ({
      focusObject: (id) => sceneApiRef.current?.focusObject(id) ?? false,
      resetCamera: () => sceneApiRef.current?.resetCamera(),
      captureThumbnail: () => sceneApiRef.current?.captureThumbnail(),
      captureHighResPng: (w, h) => sceneApiRef.current?.captureHighResPng(w, h),
      renderPreviewThumbnail: (k) => sceneApiRef.current?.renderPreviewThumbnail(k),
      snapAllObjectsToGround: () => sceneApiRef.current?.snapAllObjectsToGround(),
      resetDestructibles: () => sceneApiRef.current?.resetDestructibles(),
      resetRunVehicles: () => sceneApiRef.current?.resetRunVehicles(),
      repairActiveVehicle: () => sceneApiRef.current?.repairActiveVehicle(),
      fireActiveWeapon: () => sceneApiRef.current?.fireActiveWeapon(),
      enterOrExitVehicle: () => sceneApiRef.current?.enterOrExitVehicle(),
      switchActiveVehicle: (targetId) => sceneApiRef.current?.switchActiveVehicle(targetId),
      toggleTrailerHitch: () => sceneApiRef.current?.toggleTrailerHitch(),
      startVideoRecording: (aspect, res, customName, preferredFormat) =>
        sceneApiRef.current?.startVideoRecording(aspect, res, customName, preferredFormat) ?? false,
      stopVideoRecording: () => sceneApiRef.current?.stopVideoRecording(),
      startLayerRecording: () => sceneApiRef.current?.startLayerRecording(),
      stopLayerRecording: () => sceneApiRef.current?.stopLayerRecording() ?? null,
      getObjectsLiveSnapshot: () => sceneApiRef.current?.getObjectsLiveSnapshot() ?? propsRef.current.objects,
    }));

    const terrainSyncRef = useRef<{ dirty: boolean }>({ dirty: true });
    const objectsSyncRef = useRef<{ dirty: boolean }>({ dirty: true });
    const visualSyncRef = useRef<{ dirty: boolean }>({ dirty: true });
    const qualitySyncRef = useRef<{ dirty: boolean }>({ dirty: true });

    useEffect(() => {
      terrainSyncRef.current.dirty = true;
    }, [props.terrain, props.libraryVersion]);

    useEffect(() => {
      objectsSyncRef.current.dirty = true;
    }, [props.objects, props.selectedId, props.libraryVersion]);

    useEffect(() => {
      visualSyncRef.current.dirty = true;
    }, [props.visual]);

    useEffect(() => {
      qualitySyncRef.current.dirty = true;
    }, [props.quality, props.ecoMode]);

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;
      let active = true;
      setReady(false);
      setInitError(null);
      setContextLost(false);

      let dispose: (() => void) | undefined;
      try {
        dispose = mountViewportEngine({
          container,
          getProps: () => propsRef.current,
          setApi: (api) => { sceneApiRef.current = api; },
          syncRefs: {
            terrain: terrainSyncRef.current,
            objects: objectsSyncRef.current,
            visual: visualSyncRef.current,
            quality: qualitySyncRef.current,
          },
          onFirstFrame: () => {
            if (active) setReady(true);
          },
          onContextLostChange: (lost) => {
            if (active) setContextLost(lost);
          },
        });
      } catch (err) {
        console.error('[SimulatorViewport init error]', err);
        if (active) {
          setInitError(err instanceof Error ? err.message : 'Gagal memuat kanvas 3D.');
        }
      }

      return () => {
        active = false;
        dispose?.();
      };
    }, [retrySeq]);

    return (
      <div className="w-full h-full absolute inset-0 overflow-hidden bg-[#0b1017]">
        <div
          ref={mountRef}
          className="w-full h-full absolute inset-0 overflow-hidden"
          aria-label="Kanvas 3D FLOW-ANIMATION"
        />

        {!ready && !initError && (
          <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
            <div className="flex items-center gap-3 rounded-xl border border-slate-700/70 bg-slate-950/85 px-4 py-2.5 text-sm text-slate-200 backdrop-blur-sm shadow-lg">
              <span className="h-4 w-4 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
              <span>Memuat dunia 3D...</span>
            </div>
          </div>
        )}

        {contextLost && !initError && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
            <div className="max-w-sm rounded-2xl border border-amber-500/40 bg-slate-900 p-5 text-center shadow-xl">
              <p className="text-base font-semibold text-amber-300">Koneksi Grafis 3D Terputus</p>
              <p className="mt-1.5 text-xs text-slate-300">
                Sedang mencoba memulihkan kanvas 3D secara otomatis...
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-4 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
              >
                Muat Ulang Halaman
              </button>
            </div>
          </div>
        )}

        {initError && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/95 p-4">
            <div className="max-w-md rounded-2xl border border-rose-500/40 bg-slate-900 p-6 text-center shadow-xl">
              <p className="text-lg font-bold text-rose-300">Kanvas 3D Gagal Dimuat</p>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">{initError}</p>
              <div className="mt-5 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setRetrySeq((n) => n + 1)}
                  className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
                >
                  Coba Lagi
                </button>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="rounded-lg border border-slate-600 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-700 cursor-pointer"
                >
                  Muat Ulang
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  },
);
