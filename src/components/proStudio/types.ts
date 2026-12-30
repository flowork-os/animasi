import { BookOpen, Sparkles, Film, MessageSquare, BadgeCheck, Package } from 'lucide-react';
import type {
  BirthdaySettings,
  BrandingSettings,
  ChatQueueItem,
  DirectorScript,
  GlobalLangCode,
  SceneThemeEffect,
  ThemePackDef,
  ThemePackId,
} from '../../sim/studioPro.ts';
import type { RuntimePluginIndex, RuntimePluginEntry } from '../../sim/runtimePlugins.ts';

export type ProTab = 'edukasi' | 'cerita' | 'shorts' | 'chat' | 'branding' | 'plugins';

export const PRO_TABS: { id: ProTab; label: string; icon: typeof BookOpen }[] = [
  { id: 'edukasi', label: 'Edukasi', icon: BookOpen },
  { id: 'cerita', label: 'Cerita & Pesta', icon: Sparkles },
  { id: 'shorts', label: 'Shorts & Script', icon: Film },
  { id: 'chat', label: 'Live Chat', icon: MessageSquare },
  { id: 'branding', label: 'Branding', icon: BadgeCheck },
  { id: 'plugins', label: 'Pack & Plugin', icon: Package },
];

export interface ProStudioModalProps {
  open: boolean;
  onClose: () => void;
  globalLang: GlobalLangCode;
  onChangeLang: (lang: GlobalLangCode) => void;
  phonicsMode: boolean;
  onTogglePhonics: () => void;
  cartoonEyes: boolean;
  onToggleCartoonEyes: () => void;
  countingDropActive: boolean;
  onToggleCountingDrop: () => void;
  onSpawnGarageSet: () => void;
  onSpawnPlaygroundSet?: () => void;
  onOpenThumbnailStudio?: () => void;
  rescueModeActive: boolean;
  onToggleRescueMode: () => void;
  themeEffect: SceneThemeEffect;
  onChangeThemeEffect: (effect: SceneThemeEffect) => void;
  birthdaySettings: BirthdaySettings;
  onChangeBirthday: (next: BirthdaySettings) => void;
  onPlayBirthdaySong: () => void;
  onStartBirthdayWithSpell: (settings: BirthdaySettings) => void;
  batchStatus: { running: boolean; currentWord: string; index: number; total: number };
  onStartBatchShorts: (rawWords: string) => void;
  onStopBatchShorts: () => void;
  directorRecording: boolean;
  directorPlaying: boolean;
  directorKeyframeCount: number;
  loadedScript: DirectorScript | null;
  onToggleDirectorRecord: () => void;
  onExportDirectorScript: () => void;
  onImportDirectorScript: (file: File) => void;
  onPlayDirectorScript: () => void;
  chatQueue: ChatQueueItem[];
  onAddChatCommands: (rawText: string) => void;
  onPopNextChat: () => void;
  onRemoveChatItem: (id: string) => void;
  onClearChatQueue: () => void;
  brandingSettings: BrandingSettings;
  onChangeBranding: (next: BrandingSettings) => void;
  onApplyThemePack: (pack: ThemePackDef) => void;
  onExportThemePackZip: (packId: ThemePackId) => void;
  onImportThemePackZip: (file: File) => void;
  runtimePlugins: RuntimePluginIndex;
  onRefreshRuntimePlugins: () => void;
  onLoadRuntimePlugin: (entry: RuntimePluginEntry) => void;
}
