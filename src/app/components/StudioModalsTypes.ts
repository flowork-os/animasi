import type { Dispatch, MutableRefObject, RefObject, SetStateAction } from 'react';
import type { ImportWizardResult } from '../../components/ImportWizardModal.tsx';
import type {
  BirthdaySettings, BrandingSettings, ChatQueueItem, DirectorKeyframe, DirectorScript,
  GlobalLangCode, SceneThemeEffect, ThemePackDef, ThemePackId,
} from '../../sim/studioPro.ts';
import type { RuntimePluginEntry, RuntimePluginIndex } from '../../sim/runtimePlugins.ts';
import type { AdBillboardsConfig } from '../../sim/adBillboards.ts';
import type { AdValidationReport } from '../../sim/adPlatform.ts';
import type { HighlightEvent } from '../../sim/highlightReel.ts';
import type { YouTubeMetadata } from '../../sim/youtubeStudio.ts';
import type { ModeId } from '../../sim/modeSandbox.ts';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import type { SimulatorViewportHandle } from '../../engine/SimulatorViewport.tsx';
import type {
  AppMode, AudioSettings, BrushSettings, KidsPresetId, LiveStudioSettings, MusicTrackItem,
  ObjectCategory, PluggableManifest, RunSettings, SceneObject, SpellingSettings, VideoClip, VisualSettings,
} from '../../sim/types.ts';

export interface StudioModalsHostProps {
  visualOpen: boolean; setVisualOpen: Dispatch<SetStateAction<boolean>>;
  audioOpen: boolean; setAudioOpen: Dispatch<SetStateAction<boolean>>;
  liveModalOpen: boolean; setLiveModalOpen: Dispatch<SetStateAction<boolean>>;
  adBillboardsOpen: boolean; setAdBillboardsOpen: Dispatch<SetStateAction<boolean>>;
  proOpen: boolean; setProOpen: Dispatch<SetStateAction<boolean>>;
  infoOpen: boolean; setInfoOpen: Dispatch<SetStateAction<boolean>>;
  saveMapOpen: boolean; setSaveMapOpen: Dispatch<SetStateAction<boolean>>;
  clipsOpen: boolean; setClipsOpen: Dispatch<SetStateAction<boolean>>;
  thumbStudioOpen: boolean; setThumbStudioOpen: Dispatch<SetStateAction<boolean>>;
  highlightReelOpen: boolean; setHighlightReelOpen: Dispatch<SetStateAction<boolean>>;
  visual: VisualSettings; setVisual: Dispatch<SetStateAction<VisualSettings>>;
  liveSettings: LiveStudioSettings; setLiveSettings: Dispatch<SetStateAction<LiveStudioSettings>>;
  audioSettings: AudioSettings; setAudioSettings: Dispatch<SetStateAction<AudioSettings>>;
  musicTracks: MusicTrackItem[]; activeTrackIdx: number; musicPlaying: boolean; rescanningMusic: boolean;
  sfxStats: { totalFiles: number; folderCount: number }; rescanningSfx: boolean;
  adBillboardsConfig: AdBillboardsConfig; setAdBillboardsConfig: Dispatch<SetStateAction<AdBillboardsConfig>>;
  setAdBillboardsResetNonce: Dispatch<SetStateAction<number>>; adValidationReport: AdValidationReport | null;
  globalLang: GlobalLangCode; setGlobalLang: Dispatch<SetStateAction<GlobalLangCode>>;
  phonicsMode: boolean; setPhonicsMode: Dispatch<SetStateAction<boolean>>;
  cartoonEyes: boolean; setCartoonEyes: Dispatch<SetStateAction<boolean>>;
  countingDropActive: boolean; setCountingDropActive: Dispatch<SetStateAction<boolean>>;
  rescueModeActive: boolean; setRescueModeActive: Dispatch<SetStateAction<boolean>>;
  setRescueSubtitle: Dispatch<SetStateAction<string | null>>;
  themeEffect: SceneThemeEffect; setThemeEffect: Dispatch<SetStateAction<SceneThemeEffect>>;
  birthdaySettings: BirthdaySettings; setBirthdaySettings: Dispatch<SetStateAction<BirthdaySettings>>;
  setDriverCtaMsg: Dispatch<SetStateAction<string | null>>;
  ctaTimerRef: MutableRefObject<number | null>;
  recordKeyframeRef: MutableRefObject<((event: DirectorKeyframe['event'], value: string) => void) | null>;
  batchStatus: { running: boolean; currentWord: string; index: number; total: number };
  directorRecording: boolean; directorPlaying: boolean; directorKeyframeCount: number; loadedScript: DirectorScript | null;
  chatQueue: ChatQueueItem[]; setChatQueue: Dispatch<SetStateAction<ChatQueueItem[]>>;
  brandingSettings: BrandingSettings; setBrandingSettings: Dispatch<SetStateAction<BrandingSettings>>;
  runtimePlugins: RuntimePluginIndex;
  wizardState: { file: File; defaultKind: 'object' | 'map'; defaultCategory: ObjectCategory; manifest: PluggableManifest | null; busy: boolean; errorText: string | null } | null;
  setWizardState: Dispatch<SetStateAction<StudioModalsHostProps['wizardState']>>;
  mapName: string; videoClips: VideoClip[]; setVideoClips: Dispatch<SetStateAction<VideoClip[]>>;
  thumbStudioTarget: { aspect: '16:9' | '9:16'; frameDataUrl?: string; meta?: YouTubeMetadata | null } | null;
  recordAspect: '16:9' | '9:16'; spelling: SpellingSettings; setSpelling: Dispatch<SetStateAction<SpellingSettings>>;
  objects: SceneObject[]; highlightEvents: HighlightEvent[]; setHighlightEvents: Dispatch<SetStateAction<HighlightEvent[]>>;
  setMode: Dispatch<SetStateAction<AppMode>>; setRunSettings: Dispatch<SetStateAction<RunSettings>>; setBrush: Dispatch<SetStateAction<BrushSettings>>;
  audioEngine: StudioAudioEngine; viewportRef: RefObject<SimulatorViewportHandle | null>;
  deactivateAllModesExcept: (keep: ModeId | 'none', opts?: { keepBirthday?: boolean; keepAutoTraffic?: boolean }) => void;
  showToast: (msg: string, durationMs?: number) => void;
  handleAddMusicTracks: (files: FileList) => void;
  handleRescanMusicFolder: (silent?: boolean) => Promise<void>;
  handleRemoveTrack: (idx: number) => void; handleSelectTrack: (idx: number) => void;
  handleToggleMusicPlay: () => void; handleNextTrack: () => void; handlePrevTrack: () => void;
  handleRescanSfxFolder: () => Promise<void>; handleLoadKidsPreset: (id: KidsPresetId) => void;
  handleCaptureThumbnail1080: () => void; handleSpawnGarageSet: () => void; handleSpawnPlaygroundSet: () => void;
  handleOpenThumbnailStudio: (clip?: { aspect: '16:9' | '9:16'; thumbnailDataUrl?: string; youtubeMeta?: VideoClip['youtubeMeta'] }) => void;
  handleStartBatchShorts: (rawWords: string) => void; stopBatchShorts: () => void;
  handleToggleDirectorRecord: () => void; handleExportDirectorScript: () => void;
  handleImportDirectorScript: (file: File) => Promise<void>; handlePlayDirectorScript: () => void;
  handleAddChatCommands: (rawText: string) => void; handlePopNextChat: () => void;
  handleApplyThemePack: (pack: ThemePackDef) => void;
  handleExportThemePackZip: (packId: ThemePackId) => Promise<void>;
  handleImportThemePackZip: (file: File) => Promise<void>;
  handleRefreshRuntimePlugins: () => Promise<void>;
  handleLoadRuntimePlugin: (entry: RuntimePluginEntry) => Promise<void>;
  handleConfirmImportWizard: (res: ImportWizardResult) => Promise<void>;
  handleSaveMapSlot: (name: string) => void;
}
