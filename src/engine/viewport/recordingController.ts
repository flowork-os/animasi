import type * as THREE from 'three';
import { computeCoverCrop, getRecordDimensions } from '../../sim/pluggable.ts';
import type { RecordFormat, RecordResolution } from '../../sim/types.ts';
import { getRecordMimeCandidates, pickRecordMimeType } from '../audio.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface RecordingControllerDeps {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  canvas: HTMLCanvasElement;
  isSoftwareGl: boolean;
  getProps: () => SimulatorViewportProps;
  drawAllRecordOverlays: (ctx2: CanvasRenderingContext2D, w: number, h: number) => void;
  onBattleHookRearm: () => void;
}

export interface RecordingStateView {
  mediaRecorder: MediaRecorder | null;
  recordCanvas: HTMLCanvasElement | null;
  recordCtx: CanvasRenderingContext2D | null;
  recordAspect: '16:9' | '9:16';
}

export interface RecordingControllerHandle {
  getState: () => RecordingStateView;
  startVideoRecording: (
    aspect: '16:9' | '9:16',
    resolution?: RecordResolution,
    customName?: string,
    preferredFormat?: RecordFormat,
  ) => boolean;
  stopVideoRecording: () => void;
}

export function createRecordingController(
  deps: RecordingControllerDeps,
): RecordingControllerHandle {
  const {
    renderer, scene, camera, canvas, isSoftwareGl,
    getProps, drawAllRecordOverlays, onBattleHookRearm,
  } = deps;

  let mediaRecorder: MediaRecorder | null = null;
  let activeRecordSessionId = 0;
  let recordCanvas: HTMLCanvasElement | null = null;
  let recordCtx: CanvasRenderingContext2D | null = null;
  let recordPrevSize: { w: number; h: number; pr: number } | null = null;
  let recordAspect: '16:9' | '9:16' = '16:9';

  const restorePrevSize = () => {
    if (!recordPrevSize) return;
    renderer.setPixelRatio(recordPrevSize.pr);
    renderer.setSize(recordPrevSize.w, recordPrevSize.h, false);
    camera.aspect = recordPrevSize.w / recordPrevSize.h;
    camera.updateProjectionMatrix();
    recordPrevSize = null;
  };

  const startVideoRecording = (
    aspect: '16:9' | '9:16',
    resolution: RecordResolution = '1080p',
    customName?: string,
    preferredFormat: RecordFormat = 'mp4',
  ): boolean => {
    const props = getProps();
    if (typeof MediaRecorder === 'undefined') {
      props.onToast('Browser tidak mendukung rekam video kanvas.');
      return false;
    }
    const sessionId = ++activeRecordSessionId;
    try {
      const maxDim = Math.max(
        1920,
        (renderer.capabilities as unknown as { maxTextureSize?: number }).maxTextureSize ?? 4096,
      );
      const dims = getRecordDimensions(aspect, resolution, Math.min(maxDim, 4096));
      const localChunks: Blob[] = [];
      const localAspect = aspect;
      const localResolution = resolution;
      const localWidth = dims.width;
      const localHeight = dims.height;
      const localCustomName = customName;
      recordAspect = localAspect;

      const offCanvas = document.createElement('canvas');
      offCanvas.width = localWidth;
      offCanvas.height = localHeight;
      const offCtx = offCanvas.getContext('2d');
      if (!offCtx || !offCanvas.captureStream) {
        props.onToast('Browser tidak mendukung rekam video kanvas.');
        return false;
      }
      recordCanvas = offCanvas;
      recordCtx = offCtx;

      renderer.render(scene, camera);
      const crop = computeCoverCrop(canvas.width, canvas.height, offCanvas.width, offCanvas.height);
      offCtx.drawImage(canvas, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, offCanvas.width, offCanvas.height);
      drawAllRecordOverlays(offCtx, offCanvas.width, offCanvas.height);

      props.audioEngine.setRecordingActive(true);
      const videoStream = offCanvas.captureStream(30);
      const localVideoTracks = videoStream.getVideoTracks();
      const rawAudioTracks = props.audioEngine.getRecordingAudioTracks(true);
      const sharedDestTracks = new Set(props.audioEngine.getRecordingAudioTracks(false));
      const clonedAudioTracks = rawAudioTracks.filter((t) => !sharedDestTracks.has(t));
      const stopLocalSessionTracks = () => {
        localVideoTracks.forEach((t) => {
          try { t.stop(); } catch { /* ignore */ }
        });
        clonedAudioTracks.forEach((t) => {
          try { t.stop(); } catch { /* ignore */ }
        });
      };

      const stream = new MediaStream([...localVideoTracks, ...rawAudioTracks]);
      const candidates = getRecordMimeCandidates(preferredFormat, rawAudioTracks.length > 0).filter(
        (m) => MediaRecorder.isTypeSupported(m),
      );
      const fallbackMime = pickRecordMimeType((m) => MediaRecorder.isTypeSupported(m));
      const tryList = candidates.length > 0 ? candidates : [fallbackMime];

      let chosenRecorder: MediaRecorder | null = null;
      let chosenMime = 'video/webm';
      for (const candidate of tryList) {
        try {
          const recorderOpts: MediaRecorderOptions = {
            mimeType: candidate,
            videoBitsPerSecond: dims.bitrate,
          };
          if (rawAudioTracks.length > 0) recorderOpts.audioBitsPerSecond = 128_000;
          chosenRecorder = new MediaRecorder(stream, recorderOpts);
          chosenMime = candidate;
          break;
        } catch {
          // Try next codec candidate
        }
      }
      if (!chosenRecorder) {
        chosenRecorder = new MediaRecorder(stream, { videoBitsPerSecond: dims.bitrate });
        chosenMime = chosenRecorder.mimeType || 'video/webm';
      }

      const localRecorder = chosenRecorder;
      const localMimeType = chosenMime;
      const localFormat: RecordFormat = localMimeType.startsWith('video/mp4') ? 'mp4' : 'webm';
      const localStartMs = Date.now();
      mediaRecorder = localRecorder;
      localRecorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) localChunks.push(ev.data);
      };
      localRecorder.onstop = () => {
        const curProps = getProps();
        const actualType = localMimeType.startsWith('video/mp4') ? 'video/mp4' : 'video/webm';
        const actualFmt: RecordFormat = actualType === 'video/mp4' ? 'mp4' : 'webm';
        const blob = new Blob(localChunks, { type: actualType });
        const url = URL.createObjectURL(blob);
        const durationSec = Math.max(1, Math.round((Date.now() - localStartMs) / 1000));
        const isLatestSession = sessionId === activeRecordSessionId;
        stopLocalSessionTracks();
        if (isLatestSession) {
          recordCanvas = null;
          recordCtx = null;
          if (!mediaRecorder || mediaRecorder === localRecorder) {
            mediaRecorder = null;
            curProps.audioEngine.setRecordingActive(false);
          }
          restorePrevSize();
        }
        curProps.audioEngine.ensureRunning();
        curProps.onVideoSaved({
          id: `clip_${Date.now().toString(36)}_${sessionId}`,
          name:
            localCustomName ||
            `Rekaman ${localResolution.toUpperCase()} ${new Date().toLocaleTimeString('id-ID')}`,
          url,
          aspect: localAspect,
          resolution: localResolution,
          format: actualFmt,
          mimeType: localMimeType,
          width: localWidth,
          height: localHeight,
          durationSec,
          sizeBytes: blob.size,
          createdAt: new Date().toISOString(),
        });
      };

      onBattleHookRearm();
      localRecorder.start(250);
      const resLabel = localResolution.toUpperCase();
      const fmtLabel = localFormat.toUpperCase();
      const fellBack = preferredFormat === 'mp4' && localFormat !== 'mp4';
      props.onToast(
        fellBack
          ? `Browser belum mendukung MP4 langsung — rekam ${resLabel} (${localAspect}) sebagai WebM.`
          : dims.clamped || isSoftwareGl
            ? `Rekam ${fmtLabel} ${resLabel} (${localAspect}) dimulai.`
            : `Rekam ${fmtLabel} ${resLabel} (${localWidth}×${localHeight}) dimulai!`,
      );
      return true;
    } catch {
      if (sessionId === activeRecordSessionId) {
        getProps().audioEngine.setRecordingActive(false);
        recordCanvas = null;
        recordCtx = null;
        restorePrevSize();
      }
      getProps().onToast('Gagal memulai perekaman video.');
      return false;
    }
  };

  const stopVideoRecording = () => {
    const rec = mediaRecorder;
    if (rec && rec.state !== 'inactive') {
      mediaRecorder = null;
      rec.stop();
    }
  };

  return {
    getState: () => ({ mediaRecorder, recordCanvas, recordCtx, recordAspect }),
    startVideoRecording,
    stopVideoRecording,
  };
}
