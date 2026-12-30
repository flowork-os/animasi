import { useCallback, useEffect, useRef, useState, type Dispatch, type MutableRefObject, type RefObject, type SetStateAction } from 'react';
import {
  loadBrandingSettings, parseLiveChatCommands, saveBrandingSettings,
  type BirthdaySettings, type BrandingSettings, type ChatQueueItem,
  type DirectorKeyframe, type GlobalLangCode, type SceneThemeEffect,
} from '../../sim/studioPro.ts';
import type { ModeId } from '../../sim/modeSandbox.ts';
import type { SimulatorViewportHandle } from '../../engine/SimulatorViewport.tsx';
import type { AppMode, ObjectCategory, RunSettings, SceneObject, SpellingSettings, TerrainState, VisualSettings } from '../../sim/types.ts';
import { DEFAULT_BIRTHDAY_SETTINGS } from '../defaults.ts';
import { useThemeAndPlugins } from './useThemeAndPlugins.ts';

interface UseStudioExtrasParams {
  objects: SceneObject[];
  setObjects: Dispatch<SetStateAction<SceneObject[]>>;
  terrain: TerrainState;
  setTerrain: Dispatch<SetStateAction<TerrainState>>;
  setVisual: Dispatch<SetStateAction<VisualSettings>>;
  setMapName: Dispatch<SetStateAction<string>>;
  setSpelling: Dispatch<SetStateAction<SpellingSettings>>;
  setRunSettings: Dispatch<SetStateAction<RunSettings>>;
  setMode: Dispatch<SetStateAction<AppMode>>;
  setProOpen: Dispatch<SetStateAction<boolean>>;
  viewportRef: RefObject<SimulatorViewportHandle | null>;
  phonicsModeRef: MutableRefObject<boolean>;
  globalLangRef: MutableRefObject<GlobalLangCode>;
  recordKeyframeRef: MutableRefObject<((event: DirectorKeyframe['event'], value: string) => void) | null>;
  showToastRef: MutableRefObject<(msg: string, durationMs?: number) => void>;
  deactivateAllModesExcept: (keep: ModeId | 'none') => void;
  handleUploadCustomModel: (file: File, category: ObjectCategory | 'map') => Promise<void>;
}

export function useStudioExtras(p: UseStudioExtrasParams) {
  const [globalLang, setGlobalLang] = useState<GlobalLangCode>('en');
  const [phonicsMode, setPhonicsMode] = useState(false);
  const [cartoonEyes, setCartoonEyes] = useState(false);
  const [countingDropActive, setCountingDropActive] = useState(false);
  const [rescueModeActive, setRescueModeActive] = useState(false);
  const [rescueSubtitle, setRescueSubtitle] = useState<string | null>(null);
  const [themeEffect, setThemeEffect] = useState<SceneThemeEffect>('none');
  const [birthdaySettings, setBirthdaySettings] = useState<BirthdaySettings>(DEFAULT_BIRTHDAY_SETTINGS);
  const [birthdayFinale, setBirthdayFinale] = useState<{ name: string; message: string; seq: number } | null>(null);
  const [driverCtaMsg, setDriverCtaMsg] = useState<string | null>(null);
  const finaleTimerRef = useRef<number | null>(null);
  const ctaTimerRef = useRef<number | null>(null);
  const [brandingSettings, setBrandingSettings] = useState<BrandingSettings>(() => loadBrandingSettings());
  const [chatQueue, setChatQueue] = useState<ChatQueueItem[]>([]);
  const [activeViewerBadge, setActiveViewerBadge] = useState<{ viewer: string; word: string } | null>(null);

  useEffect(() => { p.phonicsModeRef.current = phonicsMode; }, [phonicsMode, p.phonicsModeRef]);
  useEffect(() => { p.globalLangRef.current = globalLang; }, [globalLang, p.globalLangRef]);
  useEffect(() => { saveBrandingSettings(brandingSettings); }, [brandingSettings]);

  const themePlugins = useThemeAndPlugins({
    objects: p.objects, setObjects: p.setObjects, terrain: p.terrain, setTerrain: p.setTerrain,
    setVisual: p.setVisual, setMapName: p.setMapName, setSpelling: p.setSpelling, setThemeEffect,
    setProOpen: p.setProOpen, viewportRef: p.viewportRef, showToastRef: p.showToastRef,
    handleUploadCustomModel: p.handleUploadCustomModel,
  });

  const handleAddChatCommands = useCallback((rawText: string) => {
    const items = parseLiveChatCommands(rawText);
    if (items.length === 0) { p.showToastRef.current('Tidak ada kata aman anak yang valid dari komentar.'); return; }
    setChatQueue((prev) => [...prev, ...items]);
    p.showToastRef.current(`${items.length} request penonton masuk ke antrean!`);
  }, [p.showToastRef]);

  const handlePopNextChat = useCallback(() => {
    setChatQueue((prev) => {
      if (prev.length === 0) return prev;
      const [first, ...rest] = prev;
      p.deactivateAllModesExcept('edu_spelling');
      setActiveViewerBadge({ viewer: first.viewer, word: first.word });
      p.setSpelling((s) => ({ ...s, active: true, rawInput: first.word, wordIndex: 0 }));
      p.setMode('play'); p.setRunSettings((r) => ({ ...r, active: false, paused: false, autoTraffic: false }));
      p.recordKeyframeRef.current?.('word', first.word); p.setProOpen(false);
      p.showToastRef.current(`Mengeja "${first.word}" (request @${first.viewer})!`);
      return rest;
    });
  }, [p]);

  const handleBirthdayFinale = useCallback((word: string) => {
    const msg = (birthdaySettings.cakeMessage || 'HAPPY BIRTHDAY').trim().toUpperCase();
    setBirthdayFinale((prev) => ({ name: word.toUpperCase(), message: msg, seq: (prev?.seq ?? 0) + 1 }));
    if (finaleTimerRef.current) window.clearTimeout(finaleTimerRef.current);
    finaleTimerRef.current = window.setTimeout(() => setBirthdayFinale(null), 5800);
  }, [birthdaySettings.cakeMessage]);

  const handleDriverCta = useCallback((line: string) => {
    setDriverCtaMsg(line);
    if (ctaTimerRef.current) window.clearTimeout(ctaTimerRef.current);
    ctaTimerRef.current = window.setTimeout(() => setDriverCtaMsg(null), 6500);
  }, []);

  return {
    globalLang, setGlobalLang, phonicsMode, setPhonicsMode, cartoonEyes, setCartoonEyes,
    countingDropActive, setCountingDropActive, rescueModeActive, setRescueModeActive,
    rescueSubtitle, setRescueSubtitle, themeEffect, setThemeEffect,
    birthdaySettings, setBirthdaySettings, birthdayFinale, driverCtaMsg, setDriverCtaMsg,
    ctaTimerRef, brandingSettings, setBrandingSettings, chatQueue, setChatQueue,
    activeViewerBadge, ...themePlugins,
    handleAddChatCommands, handlePopNextChat, handleBirthdayFinale, handleDriverCta,
  };
}
