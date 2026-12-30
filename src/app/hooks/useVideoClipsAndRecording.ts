import { useCallback, useRef, useState, type Dispatch, type MutableRefObject, type RefObject, type SetStateAction } from 'react';
import { isPlaygroundAsset } from '../../sim/playground.ts';
import {
  drawYouTubeThumbnail,
  generateYouTubeMetadata,
  type YouTubeMetadata,
} from '../../sim/youtubeStudio.ts';
import { createHighlightEvent, type HighlightEvent, type HighlightEventKind } from '../../sim/highlightReel.ts';
import type { BirthdaySettings, BrandingSettings, GlobalLangCode } from '../../sim/studioPro.ts';
import type { BattleSettings } from '../../sim/battle.ts';
import type { SimulatorViewportHandle } from '../../engine/SimulatorViewport.tsx';
import type { RecordedLayer, RecordResolution, SceneObject, SpellingSettings, VideoClip } from '../../sim/types.ts';

interface UseVideoClipsAndRecordingParams {
  objects: SceneObject[];
  mapName: string;
  spelling: SpellingSettings;
  globalLang: GlobalLangCode;
  birthdaySettings: BirthdaySettings;
  brandingSettings: BrandingSettings;
  battleSettings: BattleSettings;
  recordAspect: '16:9' | '9:16';
  recordResolution: RecordResolution;
  isRecordingVideo: boolean;
  setIsRecordingVideo: Dispatch<SetStateAction<boolean>>;
  isRecordingRef: MutableRefObject<boolean>;
  battleAutoDownloadRef: MutableRefObject<boolean>;
  battleBatchTimerRef: MutableRefObject<number | null>;
  ensureMusicPlayingForRecording: () => void;
  restoreMusicAfterDownload: () => void;
  clearBattleAutoRecTimers: () => void;
  handleStopBatchBattleShorts: () => void;
  setToastMsg: Dispatch<SetStateAction<string | null>>;
  viewportRef: RefObject<SimulatorViewportHandle | null>;
  showToast: (msg: string, durationMs?: number) => void;
}

export function useVideoClipsAndRecording(p: UseVideoClipsAndRecordingParams) {
  const [isRecordingLayer, setIsRecordingLayer] = useState(false);
  const [recordedLayers, setRecordedLayers] = useState<RecordedLayer[]>([]);
  const [videoClips, setVideoClips] = useState<VideoClip[]>([]);
  const [clipsOpen, setClipsOpen] = useState(false);
  const [thumbStudioOpen, setThumbStudioOpen] = useState(false);
  const [thumbStudioTarget, setThumbStudioTarget] = useState<{
    aspect: '16:9' | '9:16';
    frameDataUrl?: string;
    meta?: YouTubeMetadata | null;
  } | null>(null);
  const [highlightReelOpen, setHighlightReelOpen] = useState(false);
  const [highlightEvents, setHighlightEvents] = useState<HighlightEvent[]>([]);
  const highlightSeqRef = useRef(0);

  const handleOpenThumbnailStudio = useCallback(
    (clip?: { aspect: '16:9' | '9:16'; thumbnailDataUrl?: string; youtubeMeta?: VideoClip['youtubeMeta'] }) => {
      if (clip) {
        setThumbStudioTarget({
          aspect: clip.aspect,
          frameDataUrl: p.viewportRef.current?.captureThumbnail() || clip.thumbnailDataUrl,
          meta: clip.youtubeMeta
            ? {
                title: clip.youtubeMeta.title ?? '',
                description: clip.youtubeMeta.description ?? '',
                tags: clip.youtubeMeta.tags ?? [],
                hashtags: clip.youtubeMeta.hashtags ?? [],
                thumbnailHeadline: clip.youtubeMeta.thumbnailHeadline ?? '',
                thumbnailBadge: clip.youtubeMeta.thumbnailBadge ?? '',
                lang: p.globalLang,
              }
            : null,
        });
      } else {
        setThumbStudioTarget({
          aspect: p.recordAspect,
          frameDataUrl: p.viewportRef.current?.captureThumbnail(),
          meta: null,
        });
      }
      setThumbStudioOpen(true);
    },
    [p.globalLang, p.recordAspect, p.viewportRef],
  );

  const handleToggleRecordVideo = useCallback(() => {
    if (p.isRecordingVideo) {
      p.clearBattleAutoRecTimers();
      if (p.battleBatchTimerRef.current !== null) {
        p.handleStopBatchBattleShorts();
        return;
      }
      p.viewportRef.current?.stopVideoRecording();
      p.setIsRecordingVideo(false);
      p.isRecordingRef.current = false;
    } else {
      p.ensureMusicPlayingForRecording();
      const ok = p.viewportRef.current?.startVideoRecording(
        p.recordAspect,
        p.recordResolution,
        undefined,
        p.battleSettings.recordFormat ?? 'mp4',
      ) ?? false;
      if (ok) {
        p.setIsRecordingVideo(true);
        p.isRecordingRef.current = true;
        p.setToastMsg(null);
      }
    }
  }, [p]);

  const handleToggleRecordLayer = useCallback(() => {
    if (isRecordingLayer) {
      const layer = p.viewportRef.current?.stopLayerRecording();
      setIsRecordingLayer(false);
      if (layer) {
        setRecordedLayers((prev) => [...prev, layer]);
        p.showToast(`Layer "${layer.name}" disimpan & diputar ulang.`);
      }
    } else {
      p.viewportRef.current?.startLayerRecording();
      setIsRecordingLayer(true);
    }
  }, [isRecordingLayer, p]);

  const handleCaptureThumbnail1080 = useCallback(() => {
    const url = p.viewportRef.current?.captureHighResPng(1920, 1080);
    if (!url) { p.showToast('Gagal mengambil thumbnail 1080p.'); return; }
    const a = document.createElement('a');
    a.href = url;
    a.download = `${p.mapName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-thumbnail-1080p.png`;
    a.click();
    p.showToast('Thumbnail 1920×1080 PNG diunduh!');
  }, [p]);

  const handleHighlightEvent = useCallback(
    (kind: HighlightEventKind, title: string, detail: string, timeSec: number) => {
      highlightSeqRef.current += 1;
      const ev = createHighlightEvent(`hl_${highlightSeqRef.current}`, kind, timeSec, title, detail);
      setHighlightEvents((prev) => [...prev.slice(-59), ev]);
    },
    [],
  );

  const handleVideoSaved = useCallback(
    (clip: VideoClip) => {
      const ytMeta = generateYouTubeMetadata({
        clipName: clip.name,
        wordsRaw: p.spelling.rawInput,
        lang: p.globalLang,
        aspect: clip.aspect,
        presetName: p.mapName,
        durationSec: clip.durationSec,
        hasBirthday: p.birthdaySettings.active,
        birthdayName: p.birthdaySettings.childName,
        hasPlayground: p.objects.some((o) => isPlaygroundAsset(o.assetId)),
        channelName: p.brandingSettings.channelName,
        battleActive: p.battleSettings.active,
        battleMode: p.battleSettings.battleMode,
        heroName: p.objects.find((o) => o.isMainVehicle)?.name,
      });
      if (p.battleAutoDownloadRef.current) {
        const ext = clip.format === 'mp4' ? 'mp4' : 'webm';
        const safeBase = clip.name.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'video-short';
        const a = document.createElement('a');
        a.href = clip.url;
        a.download = `${safeBase}.${ext}`;
        a.rel = 'noopener';
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        window.setTimeout(() => a.remove(), 400);
        window.setTimeout(() => p.restoreMusicAfterDownload(), 120);
        window.setTimeout(() => p.restoreMusicAfterDownload(), 600);
        window.setTimeout(() => p.restoreMusicAfterDownload(), 1500);
      }
      const rawFrame = p.viewportRef.current?.captureThumbnail();
      const saveWithThumb = (thumbUrl?: string) => {
        setVideoClips((prev) => [{
          ...clip,
          thumbnailDataUrl: thumbUrl,
          youtubeMeta: {
            title: ytMeta.title, description: ytMeta.description, tags: ytMeta.tags,
            hashtags: ytMeta.hashtags, thumbnailHeadline: ytMeta.thumbnailHeadline, thumbnailBadge: ytMeta.thumbnailBadge,
          },
        }, ...prev]);
      };
      if (rawFrame) {
        const img = new Image();
        img.onload = () => {
          const tw = clip.aspect === '9:16' ? 540 : 640;
          const th = clip.aspect === '9:16' ? 960 : 360;
          const c = document.createElement('canvas');
          c.width = tw; c.height = th;
          const ctx = c.getContext('2d');
          if (ctx) {
            drawYouTubeThumbnail(ctx, tw, th, img, img.naturalWidth, img.naturalHeight, {
              aspect: clip.aspect, headline: ytMeta.thumbnailHeadline, badge: ytMeta.thumbnailBadge,
              channelName: p.brandingSettings.channelName, showChannel: true, themeId: 'rainbow',
            });
            saveWithThumb(c.toDataURL('image/png'));
          } else saveWithThumb(rawFrame);
        };
        img.onerror = () => saveWithThumb(rawFrame);
        img.src = rawFrame;
      } else saveWithThumb(undefined);
      p.showToast('Video, Thumbnail & Metadata YouTube siap! Klik ikon film di kanan atas.');
    },
    [p],
  );

  return {
    isRecordingLayer, recordedLayers, setRecordedLayers, videoClips, setVideoClips,
    clipsOpen, setClipsOpen, thumbStudioOpen, setThumbStudioOpen, thumbStudioTarget,
    highlightReelOpen, setHighlightReelOpen, highlightEvents, setHighlightEvents,
    handleOpenThumbnailStudio, handleToggleRecordVideo, handleToggleRecordLayer,
    handleCaptureThumbnail1080, handleHighlightEvent, handleVideoSaved,
  };
}
