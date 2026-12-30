import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { mountViewportEngine } from './viewport/mountViewportEngine.ts';
import type { SimulatorViewportHandle, SimulatorViewportProps } from './viewport/types.ts';

export type { SimulatorViewportHandle, SimulatorViewportProps };

export const SimulatorViewport = forwardRef<SimulatorViewportHandle, SimulatorViewportProps>(
  function SimulatorViewport(props, ref) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const propsRef = useRef(props);
    propsRef.current = props;

    const sceneApiRef = useRef<SimulatorViewportHandle | null>(null);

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
      return mountViewportEngine({
        container,
        getProps: () => propsRef.current,
        setApi: (api) => { sceneApiRef.current = api; },
        syncRefs: {
          terrain: terrainSyncRef.current,
          objects: objectsSyncRef.current,
          visual: visualSyncRef.current,
          quality: qualitySyncRef.current,
        },
      });
    }, []);

    return (
      <div
        ref={mountRef}
        className="w-full h-full absolute inset-0 overflow-hidden bg-[#0b1017]"
        aria-label="Kanvas 3D FLOW-ANIMATION"
      />
    );
  },
);
