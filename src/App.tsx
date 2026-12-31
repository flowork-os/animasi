import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StudioAudioEngine } from './engine/audio.ts';
import type { SimulatorViewportHandle } from './engine/SimulatorViewport.tsx';
import { RemoteOperatorView } from './components/RemoteOperatorView.tsx';
import type { ConcreteBattleZoneId } from './sim/battle.ts';
import type { ModeId } from './sim/modeSandbox.ts';
import type { DirectorKeyframe, GlobalLangCode } from './sim/studioPro.ts';
import type { LightMode } from './sim/types.ts';
import { DEFAULT_VISIBILITY } from './app/defaults.ts';
import { useStudioState } from './app/hooks/useStudioState.ts';
import { useMusicController } from './app/hooks/useMusicController.ts';
import { useSceneLibrary } from './app/hooks/useSceneLibrary.ts';
import { useSceneObjects } from './app/hooks/useSceneObjects.ts';
import { useTerrainAndMaps } from './app/hooks/useTerrainAndMaps.ts';
import { useEduPopupsAndQuiz } from './app/hooks/useEduPopupsAndQuiz.ts';
import { useStudioDeactivate } from './app/hooks/useStudioDeactivate.ts';
import { useDirectorAndBatch } from './app/hooks/useDirectorAndBatch.ts';
import { useStudioExtras } from './app/hooks/useStudioExtras.ts';
import { useBattleSpawners } from './app/hooks/useBattleSpawners.ts';
import { useBattleSession } from './app/hooks/useBattleSession.ts';
import { useChallengeModes } from './app/hooks/useChallengeModes.ts';
import { useLiveOperator } from './app/hooks/useLiveOperator.ts';
import { useVideoClipsAndRecording } from './app/hooks/useVideoClipsAndRecording.ts';
import { useModeSandboxSync } from './app/hooks/useModeSandboxSync.ts';
import { useGuessSoundMode } from './app/hooks/useGuessSoundMode.ts';
import { useColorMode } from './app/hooks/useColorMode.ts';
import { useGarageMatch } from './app/hooks/useGarageMatch.ts';
import { useConvoyOrder } from './app/hooks/useConvoyOrder.ts';
import { useShadowQuiz } from './app/hooks/useShadowQuiz.ts';
import { useCrashRace } from './app/hooks/useCrashRace.ts';
import { useEscapeRun } from './app/hooks/useEscapeRun.ts';
import { useTugOfWar } from './app/hooks/useTugOfWar.ts';
import { useDominoChain } from './app/hooks/useDominoChain.ts';
import { useSqueezeGate } from './app/hooks/useSqueezeGate.ts';
import { useFragileBridge } from './app/hooks/useFragileBridge.ts';
import { useRescueTeam } from './app/hooks/useRescueTeam.ts';
import { StudioMusicAudio } from './app/components/StudioMusicAudio.tsx';
import { StudioViewportSection } from './app/components/StudioViewportSection.tsx';
import { StudioOverlays } from './app/components/StudioOverlays.tsx';
import { StudioPanelsHost } from './app/components/StudioPanelsHost.tsx';
import { StudioModalsHost } from './app/components/StudioModalsHost.tsx';
import { useVideoGenController } from './app/hooks/useVideoGenController.ts';
import { VideoGeneratorModal } from './components/videoGen/VideoGeneratorModal.tsx';
import { VideoGenProgressCard } from './components/videoGen/VideoGenProgressCard.tsx';
import { VClipStudioView } from './components/vclip/VClipStudioView.tsx';

export default function App({ onLogout }: { onLogout?: () => void } = {}) {
  const viewportRef = useRef<SimulatorViewportHandle | null>(null);
  const audioEngine = useMemo(() => new StudioAudioEngine(), []);
  const musicAudioRef = useRef<HTMLAudioElement | null>(null);
  const musicResumeTimeRef = useRef(0);
  const [musicElKey, setMusicElKey] = useState(0);
  const st = useStudioState();

  // Cross-hook mutable refs preventing circular dependencies
  const battleActiveRef = useRef(false);
  battleActiveRef.current = st.battleSettings.active;
  const isRecordingRef = useRef(false);
  const phonicsModeRef = useRef(false);
  const globalLangRef = useRef<GlobalLangCode>('en');
  const recordKeyframeRef = useRef<((event: DirectorKeyframe['event'], value: string) => void) | null>(null);
  const showToastRef = useRef<(msg: string, durationMs?: number) => void>(() => {});
  const ensureMusicPlayingForRecordingRef = useRef<() => void>(() => {});
  const lastBattleZoneRef = useRef<ConcreteBattleZoneId | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = useCallback((msg: string, durationMs = 2600) => {
    if (battleActiveRef.current || isRecordingRef.current) return;
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), durationMs);
  }, []);
  useEffect(() => { showToastRef.current = showToast; }, [showToast]);
  useEffect(() => () => { audioEngine.dispose(); }, [audioEngine]);

  const deactivateRef = useRef<(keep: ModeId | 'none', opts?: { keepBirthday?: boolean; keepAutoTraffic?: boolean }) => void>(() => {});
  const deactivateAllModesExcept = useCallback((keep: ModeId | 'none', opts?: { keepBirthday?: boolean; keepAutoTraffic?: boolean }) => deactivateRef.current(keep, opts), []);

  // Domain hooks
  const library = useSceneLibrary({ objects: st.objects, setObjects: st.setObjects, terrain: st.terrain, setTerrain: st.setTerrain, setMapName: st.setMapName, setSelectedId: st.setSelectedId, setActiveTab: st.setActiveTab, viewportRef, showToast });
  const objOps = useSceneObjects({ objects: st.objects, setObjects: st.setObjects, selectedId: st.selectedId, setSelectedId: st.setSelectedId, trackTargetObj: st.trackTargetObj, terrain: st.terrain, audioEngine, viewportRef, showToast });
  const maps = useTerrainAndMaps({ mapName: st.mapName, setMapName: st.setMapName, terrain: st.terrain, setTerrain: st.setTerrain, visual: st.visual, setVisual: st.setVisual, objects: st.objects, setObjects: st.setObjects, runSettings: st.runSettings, setRunSettings: st.setRunSettings, setSpelling: st.setSpelling, setSelectedId: st.setSelectedId, setSaveMapOpen: st.setSaveMapOpen, mapSelection: st.mapSelection, setMapSelection: st.setMapSelection, tourActorSelection: st.tourActorSelection, battleHeroSelection: st.battleHeroSelection, viewportRef, showToast });
  const edu = useEduPopupsAndQuiz({ objects: st.objects, setObjects: st.setObjects, trackTargetObj: st.trackTargetObj, terrain: st.terrain, spelling: st.spelling, setSpelling: st.setSpelling, setRunSettings: st.setRunSettings, setCameraMode: st.setCameraMode, setMode: st.setMode, tourActorSelection: st.tourActorSelection, autoView: st.autoView, adBillboardsConfig: st.adBillboardsConfig, audioEngine, battleActiveRef, phonicsModeRef, recordKeyframeRef, deactivateAllModesExcept, prepareRandomMapAndActor: maps.prepareRandomMapAndActor, showToast });
  useEffect(() => () => edu.clearEduTimers(), [edu.clearEduTimers]); // eslint-disable-line react-hooks/exhaustive-deps

  const extras = useStudioExtras({ objects: st.objects, setObjects: st.setObjects, terrain: st.terrain, setTerrain: st.setTerrain, setVisual: st.setVisual, setMapName: st.setMapName, setSpelling: st.setSpelling, setRunSettings: st.setRunSettings, setMode: st.setMode, setProOpen: st.setProOpen, viewportRef, phonicsModeRef, globalLangRef, recordKeyframeRef, showToastRef, deactivateAllModesExcept, handleUploadCustomModel: library.handleUploadCustomModel });
  const director = useDirectorAndBatch({ audioEngine, viewportRef, spelling: st.spelling, setSpelling: st.setSpelling, setMode: st.setMode, setRunSettings: st.setRunSettings, setProOpen: st.setProOpen, setGlobalLang: extras.setGlobalLang, setThemeEffect: extras.setThemeEffect, setRescueModeActive: extras.setRescueModeActive, setBirthdaySettings: extras.setBirthdaySettings, globalLangRef, battleRecordFormatRef: st.battleRecordFormatRef, ensureMusicPlayingForRecordingRef, recordKeyframeRef, showToastRef, deactivateAllModesExcept, showEduPopup: edu.showEduPopup });
  const music = useMusicController({ audioEngine, audioSettings: st.audioSettings, battleActive: st.battleSettings.active, isRecordingVideo: st.isRecordingVideo, directorRecording: director.directorRecording, showToast, setMusicElKey, musicAudioRef, musicResumeTimeRef });
  ensureMusicPlayingForRecordingRef.current = music.ensureMusicPlayingForRecording;

  const spawners = useBattleSpawners({ objects: st.objects, setObjects: st.setObjects, terrain: st.terrain, setSelectedId: st.setSelectedId, setBattleHeroSelection: st.setBattleHeroSelection, battleSettings: st.battleSettings, setBattleSettings: st.setBattleSettings, lastBattleZoneRef, viewportRef, showToast });
  const battle = useBattleSession({ objects: st.objects, setObjects: st.setObjects, setVisual: st.setVisual, setThemeEffect: extras.setThemeEffect, setRunSettings: st.setRunSettings, setRecordAspect: st.setRecordAspect, recordResolution: st.recordResolution, setIsRecordingVideo: st.setIsRecordingVideo, setMode: st.setMode, setEduPopup: edu.setEduPopup, setToastMsg, battleSettings: st.battleSettings, setBattleSettings: st.setBattleSettings, battleActiveRef, isRecordingRef, battleAutoDownloadRef: st.battleAutoDownloadRef, battleRecordFormatRef: st.battleRecordFormatRef, lastBattleZoneRef, eduPopupTimerRef: edu.eduPopupTimerRef, toastTimerRef, ensureMusicPlayingForRecordingRef, showToastRef, audioEngine, viewportRef, prepareRandomMapAndActor: maps.prepareRandomMapAndActor, deactivateAllModesExcept, showToast });
  const challenges = useChallengeModes({ objects: st.objects, setObjects: st.setObjects, terrain: st.terrain, setRunSettings: st.setRunSettings, setBattleSettings: st.setBattleSettings, setMode: st.setMode, viewportRef, deactivateAllModesExcept, showToast });
  const live = useLiveOperator({ mode: st.mode, mapName: st.mapName, setMapName: st.setMapName, telemetry: st.telemetry, setTerrain: st.setTerrain, setObjects: st.setObjects, setVisual: st.setVisual, setRunSettings: st.setRunSettings, setBrush: st.setBrush, setSelectedId: st.setSelectedId, setUiHidden: st.setUiHidden, audioEngine, viewportRef, showToast });
  const rec = useVideoClipsAndRecording({ objects: st.objects, mapName: st.mapName, spelling: st.spelling, globalLang: extras.globalLang, birthdaySettings: extras.birthdaySettings, brandingSettings: extras.brandingSettings, battleSettings: st.battleSettings, recordAspect: st.recordAspect, recordResolution: st.recordResolution, isRecordingVideo: st.isRecordingVideo, setIsRecordingVideo: st.setIsRecordingVideo, isRecordingRef, battleAutoDownloadRef: st.battleAutoDownloadRef, battleBatchTimerRef: battle.battleBatchTimerRef, ensureMusicPlayingForRecording: music.ensureMusicPlayingForRecording, restoreMusicAfterDownload: music.restoreMusicAfterDownload, clearBattleAutoRecTimers: battle.clearBattleAutoRecTimers, handleStopBatchBattleShorts: battle.handleStopBatchBattleShorts, setToastMsg, viewportRef, showToast });
  const guessSound = useGuessSoundMode({ audioEngine, terrain: st.terrain, setMode: st.setMode, setCameraMode: st.setCameraMode, deactivateAllModesExcept, prepareRandomMapAndActor: maps.prepareRandomMapAndActor, showToast });
  const guessSoundActive = Boolean(guessSound.plan && st.mode === 'play');
  const colorMode = useColorMode({ audioEngine, terrain: st.terrain, setMode: st.setMode, setCameraMode: st.setCameraMode, deactivateAllModesExcept, prepareRandomMapAndActor: maps.prepareRandomMapAndActor, showToast });
  const colorModeActive = Boolean(colorMode.plan && st.mode === 'play');
  const garageMatch = useGarageMatch({ audioEngine, terrain: st.terrain, setMode: st.setMode, setCameraMode: st.setCameraMode, deactivateAllModesExcept, prepareRandomMapAndActor: maps.prepareRandomMapAndActor, showToast });
  const garageMatchActive = Boolean(garageMatch.plan && st.mode === 'play');
  const convoyOrder = useConvoyOrder({ audioEngine, terrain: st.terrain, setMode: st.setMode, setCameraMode: st.setCameraMode, deactivateAllModesExcept, prepareRandomMapAndActor: maps.prepareRandomMapAndActor, showToast });
  const convoyOrderActive = Boolean(convoyOrder.plan && st.mode === 'play');
  const shadowQuiz = useShadowQuiz({ audioEngine, terrain: st.terrain, objects: st.objects, setMode: st.setMode, setCameraMode: st.setCameraMode, deactivateAllModesExcept, prepareRandomMapAndActor: maps.prepareRandomMapAndActor, showToast });
  const shadowQuizActive = Boolean(shadowQuiz.plan && st.mode === 'play');
  const crashRace = useCrashRace({ audioEngine, terrain: st.terrain, setMode: st.setMode, setCameraMode: st.setCameraMode, setRecordAspect: st.setRecordAspect, deactivateAllModesExcept, applyLoadedPreset: maps.applyLoadedPreset, showToast });
  const crashRaceActive = Boolean(crashRace.plan && st.mode === 'play');
  const escapeRun = useEscapeRun({ audioEngine, terrain: st.terrain, setMode: st.setMode, setCameraMode: st.setCameraMode, setRecordAspect: st.setRecordAspect, deactivateAllModesExcept, applyLoadedPreset: maps.applyLoadedPreset, showToast });
  const escapeRunActive = Boolean(escapeRun.plan && st.mode === 'play');
  const tugOfWar = useTugOfWar({ audioEngine, terrain: st.terrain, setMode: st.setMode, setCameraMode: st.setCameraMode, setRecordAspect: st.setRecordAspect, deactivateAllModesExcept, applyLoadedPreset: maps.applyLoadedPreset, showToast });
  const tugOfWarActive = Boolean(tugOfWar.plan && st.mode === 'play');
  const dominoChain = useDominoChain({ audioEngine, terrain: st.terrain, setMode: st.setMode, setCameraMode: st.setCameraMode, setRecordAspect: st.setRecordAspect, deactivateAllModesExcept, applyLoadedPreset: maps.applyLoadedPreset, showToast });
  const dominoChainActive = Boolean(dominoChain.plan && st.mode === 'play');
  const squeezeGate = useSqueezeGate({ audioEngine, terrain: st.terrain, setMode: st.setMode, setCameraMode: st.setCameraMode, setRecordAspect: st.setRecordAspect, deactivateAllModesExcept, applyLoadedPreset: maps.applyLoadedPreset, showToast });
  const squeezeGateActive = Boolean(squeezeGate.plan && st.mode === 'play');
  const fragileBridge = useFragileBridge({ audioEngine, terrain: st.terrain, setMode: st.setMode, setCameraMode: st.setCameraMode, setRecordAspect: st.setRecordAspect, deactivateAllModesExcept, applyLoadedPreset: maps.applyLoadedPreset, showToast });
  const fragileBridgeActive = Boolean(fragileBridge.plan && st.mode === 'play');
  const rescueTeam = useRescueTeam({ audioEngine, terrain: st.terrain, setMode: st.setMode, setCameraMode: st.setCameraMode, setRecordAspect: st.setRecordAspect, deactivateAllModesExcept, applyLoadedPreset: maps.applyLoadedPreset, showToast });
  const rescueTeamActive = Boolean(rescueTeam.plan && st.mode === 'play');
  const videoGen = useVideoGenController(showToast);
  const [vclipOpen, setVclipOpen] = useState(false);

  deactivateRef.current = useStudioDeactivate({ audioEngine, quizNextTimerRef: edu.quizNextTimerRef, setSpelling: st.setSpelling, setSpellingHud: st.setSpellingHud, setQuiz: edu.setQuiz, setBattleSettings: st.setBattleSettings, setBattleHud: battle.setBattleHud, setHeroHitMarker: battle.setHeroHitMarker, setCountingDropActive: extras.setCountingDropActive, setRescueModeActive: extras.setRescueModeActive, setRescueSubtitle: extras.setRescueSubtitle, setBirthdaySettings: extras.setBirthdaySettings, setElimRace: challenges.setElimRace, setBrush: st.setBrush, setRunSettings: st.setRunSettings, setGuessSoundPlan: guessSound.setPlan, setGuessSoundHud: guessSound.setHud, setColorModePlan: colorMode.setPlan, setColorModeHud: colorMode.setHud, setGarageMatchPlan: garageMatch.setPlan, setGarageMatchHud: garageMatch.setHud, setConvoyOrderPlan: convoyOrder.setPlan, setConvoyOrderHud: convoyOrder.setHud, setTourMomentsPlan: edu.setTourMomentsPlan, setTourMomentHud: edu.setTourMomentHud, setShadowQuizPlan: shadowQuiz.setPlan, setShadowQuizHud: shadowQuiz.setHud, setCrashRacePlan: crashRace.setPlan, setCrashRaceHud: crashRace.setHud, setCrashRacePaused: crashRace.setPaused, setEscapeRunPlan: escapeRun.setPlan, setEscapeRunHud: escapeRun.setHud, setEscapeRunPaused: escapeRun.setPaused, setTugOfWarPlan: tugOfWar.setPlan, setTugOfWarHud: tugOfWar.setHud, setTugOfWarPaused: tugOfWar.setPaused, setDominoChainPlan: dominoChain.setPlan, setDominoChainHud: dominoChain.setHud, setDominoChainPaused: dominoChain.setPaused, setSqueezeGatePlan: squeezeGate.setPlan, setSqueezeGateHud: squeezeGate.setHud, setSqueezeGatePaused: squeezeGate.setPaused, setFragileBridgePlan: fragileBridge.setPlan, setFragileBridgeHud: fragileBridge.setHud, setFragileBridgePaused: fragileBridge.setPaused, setRescueTeamPlan: rescueTeam.setPlan, setRescueTeamHud: rescueTeam.setHud, setRescueTeamPaused: rescueTeam.setPaused });
  useModeSandboxSync({ audioEngine, mode: st.mode, paused: Boolean(st.runSettings.paused), runActive: Boolean(st.runSettings.active), guessSoundActive, shadowQuizActive, colorTunnelActive: colorModeActive, garageMatchActive, convoyOrderActive, crashRaceActive, escapeRunActive, tugOfWarActive, dominoChainActive, squeezeGateActive, fragileBridgeActive, rescueTeamActive, spellingActive: Boolean(st.spelling.active), quizActive: Boolean(edu.quiz.active), countingDropActive: extras.countingDropActive, rescueActive: extras.rescueModeActive, battleActive: Boolean(st.battleSettings.active), studioMainMode: st.studioModeState.main, studioSubMode: st.studioModeState.sub });
  useEffect(() => {
    if (st.mode === 'editor' && st.studioModeState.sub === 'track' && !st.runSettings.drawingTrack) {
      st.setRunSettings((r) => ({ ...r, drawingTrack: true, loop: true }));
    }
  }, [st.mode, st.studioModeState.sub, st.runSettings.drawingTrack, st.setRunSettings]);

  const handleCycleLight = useCallback(() => { const order: LightMode[] = ['off', 'parking', 'low', 'high']; st.setLightMode((m) => order[(order.indexOf(m) + 1) % order.length]); }, [st]);
  const handleResetLayout = useCallback(() => { st.setVisibility(DEFAULT_VISIBILITY); st.setRunPanelPos({ x: 12, y: 76 }); st.setVisualOpen(false); st.setAudioOpen(false); viewportRef.current?.resetCamera(); showToast('Tata letak panel & kamera dikembalikan.'); }, [showToast, st]);
  const hideAllUiForLive = live.liveSettings.active || st.uiHidden;

  if (live.isOperatorRoute) {
    return <RemoteOperatorView onReturnToStudio={() => { window.location.hash = ''; live.setIsOperatorRoute(false); }} />;
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b1017]">
      <StudioMusicAudio
        musicElKey={musicElKey} attachMusicAudioRef={music.attachMusicAudioRef} musicAudioRef={musicAudioRef}
        musicResumeTimeRef={musicResumeTimeRef} usingBufferMusicRef={music.usingBufferMusicRef} musicPlayingRef={music.musicPlayingRef}
        userPausedMusicRef={music.userPausedMusicRef} musicTracksRef={music.musicTracksRef} handleNextTrackRef={music.handleNextTrackRef}
        musicTracks={music.musicTracks} activeTrackIdx={music.activeTrackIdx} loopMusic={st.audioSettings.loopMusic}
        audioEngine={audioEngine} restoreMusicAfterDownload={music.restoreMusicAfterDownload} handleNextTrack={music.handleNextTrack} showToast={showToast}
      />
      <StudioViewportSection
        viewportRef={viewportRef} mode={st.mode} quality={st.quality} terrain={st.terrain} displayObjects={st.displayObjects} selectedId={st.selectedId}
        visual={st.visual} audioSettings={st.audioSettings} brush={st.brush} runSettings={st.runSettings} cameraMode={st.cameraMode} lightMode={st.lightMode}
        turnSignal={st.turnSignal} hoverActive={st.hoverActive} hornPressed={st.hornPressed} touchInput={st.touchInput} recordedLayers={rec.recordedLayers}
        audioEngine={audioEngine} liveSettings={live.liveSettings} libraryVersion={library.libraryVersion} telemetry={st.telemetry}
        recordAspect={st.recordAspect} isRecordingVideo={st.isRecordingVideo} hideAllUiForLive={hideAllUiForLive} ecoMode={st.ecoMode}
        spelling={st.spelling} spellingHud={st.spellingHud} quiz={edu.quiz}
        globalLang={extras.globalLang} phonicsMode={extras.phonicsMode} cartoonEyes={extras.cartoonEyes} countingDropActive={extras.countingDropActive}
        rescueModeActive={extras.rescueModeActive} rescueSubtitle={extras.rescueSubtitle} themeEffect={extras.themeEffect}
        birthdaySettings={extras.birthdaySettings} birthdayFinale={extras.birthdayFinale} driverCtaMsg={extras.driverCtaMsg}
        brandingSettings={extras.brandingSettings} adBillboardsConfig={st.adBillboardsConfig} adBillboardsResetNonce={st.adBillboardsResetNonce}
        studioMainMode={st.studioModeState.main} studioSubMode={st.studioModeState.sub} eduPopup={edu.eduPopup}
        battleSettings={st.battleSettings} battleHud={battle.battleHud} heroHitMarker={battle.heroHitMarker}
        setSelectedId={st.setSelectedId} setTelemetry={st.setTelemetry} setLiveFocusedObj={live.setLiveFocusedObj} setHoverActive={st.setHoverActive}
        setSpelling={st.setSpelling} setSpellingHud={st.setSpellingHud} setAdValidationReport={st.setAdValidationReport} setRescueSubtitle={extras.setRescueSubtitle}
        setBattleSettings={st.setBattleSettings} setBattleHud={battle.setBattleHud}
        handleObjectTransform={objOps.handleObjectTransform} handleAddWaypoint={objOps.handleAddWaypoint} handleTerrainChange={maps.handleTerrainChange}
        handleVideoSaved={rec.handleVideoSaved} showToast={showToast} handleCycleLight={handleCycleLight}
        handleLetterHit={edu.handleLetterHit} handleShapeHit={edu.handleShapeHit} handleNumberHit={edu.handleNumberHit}
        handleAnimalHit={edu.handleAnimalHit} handleColorWash={edu.handleColorWash}
        handleQuizHit={edu.handleQuizHit} showEduPopup={edu.showEduPopup} handleBirthdayFinale={extras.handleBirthdayFinale}
        handleDriverCta={extras.handleDriverCta} triggerHeroHitMarker={battle.triggerHeroHitMarker} handleWaveCleared={spawners.handleWaveCleared}
        handleAirDropPickup={spawners.handleAirDropPickup} handleBossSummonMinions={spawners.handleBossSummonMinions}
        handleHighlightEvent={rec.handleHighlightEvent}
        handleStopBattle={battle.handleStopBattle} handleShuffleBattleZone={spawners.handleShuffleBattleZone}
        guessSoundPlan={guessSound.plan} guessSoundFormat={guessSound.format} guessSoundRunSeq={guessSound.runSeq}
        guessSoundHud={guessSound.hud} setGuessSoundHud={guessSound.setHud}
        handleGuessSoundLoopNext={guessSound.handleGuessSoundLoopNext} handleStopGuessSound={guessSound.handleStopGuessSound}
        colorModePlan={colorMode.plan} colorModeRunSeq={colorMode.runSeq}
        colorModeHud={colorMode.hud} setColorModeHud={colorMode.setHud}
        handleColorModeLoopNext={colorMode.handleColorModeLoopNext} handleStopColorMode={colorMode.handleStopColorMode}
        garageMatchPlan={garageMatch.plan} garageMatchRunSeq={garageMatch.runSeq}
        garageMatchHud={garageMatch.hud} setGarageMatchHud={garageMatch.setHud}
        handleGarageMatchLoopNext={garageMatch.handleGarageMatchLoopNext} handleStopGarageMatch={garageMatch.handleStopGarageMatch}
        convoyOrderPlan={convoyOrder.plan} convoyOrderRunSeq={convoyOrder.runSeq}
        convoyOrderHud={convoyOrder.hud} setConvoyOrderHud={convoyOrder.setHud}
        handleConvoyOrderLoopNext={convoyOrder.handleConvoyOrderLoopNext} handleStopConvoyOrder={convoyOrder.handleStopConvoyOrder}
        tourMomentsPlan={edu.tourMomentsPlan} tourMomentHud={edu.tourMomentHud} setTourMomentHud={edu.setTourMomentHud}
        shadowQuizPlan={shadowQuiz.plan} shadowQuizRunSeq={shadowQuiz.runSeq}
        shadowQuizHud={shadowQuiz.hud} setShadowQuizHud={shadowQuiz.setHud}
        handleShadowQuizLoopNext={shadowQuiz.handleShadowQuizLoopNext} handleStopShadowQuiz={shadowQuiz.handleStopShadowQuiz}
        crashRacePlan={crashRace.plan} crashRaceRunSeq={crashRace.runSeq}
        crashRacePaused={crashRace.paused} crashRaceMuted={crashRace.muted}
        crashRaceAutoLoop={crashRace.autoLoop}
        crashRaceHud={crashRace.hud} setCrashRaceHud={crashRace.setHud}
        onToggleCrashRaceAutoLoop={() => crashRace.setAutoLoop((v) => !v)}
        onToggleCrashRacePaused={() => crashRace.setPaused((v) => !v)}
        onToggleCrashRaceMuted={() => crashRace.setMuted((v) => !v)}
        handleRestartCrashRace={crashRace.handleRestartCrashRace}
        handleStopCrashRace={crashRace.handleStopCrashRace}
        handleCrashRaceLoopNext={crashRace.handleCrashRaceLoopNext}
        escapeRunPlan={escapeRun.plan} escapeRunRunSeq={escapeRun.runSeq}
        escapeRunPaused={escapeRun.paused} escapeRunMuted={escapeRun.muted}
        escapeRunAutoLoop={escapeRun.autoLoop}
        escapeRunHud={escapeRun.hud} setEscapeRunHud={escapeRun.setHud}
        onToggleEscapeRunAutoLoop={() => escapeRun.setAutoLoop((v) => !v)}
        onToggleEscapeRunPaused={() => escapeRun.setPaused((v) => !v)}
        onToggleEscapeRunMuted={() => escapeRun.setMuted((v) => !v)}
        handleRestartEscapeRun={escapeRun.handleRestartEscapeRun}
        handleStopEscapeRun={escapeRun.handleStopEscapeRun}
        handleEscapeRunLoopNext={escapeRun.handleEscapeRunLoopNext}
        tugOfWarPlan={tugOfWar.plan} tugOfWarRunSeq={tugOfWar.runSeq}
        tugOfWarPaused={tugOfWar.paused} tugOfWarMuted={tugOfWar.muted}
        tugOfWarAutoLoop={tugOfWar.autoLoop}
        tugOfWarHud={tugOfWar.hud} setTugOfWarHud={tugOfWar.setHud}
        onToggleTugOfWarAutoLoop={() => tugOfWar.setAutoLoop((v) => !v)}
        onToggleTugOfWarPaused={() => tugOfWar.setPaused((v) => !v)}
        onToggleTugOfWarMuted={() => tugOfWar.setMuted((v) => !v)}
        handleRestartTugOfWar={tugOfWar.handleRestartTugOfWar}
        handleStopTugOfWar={tugOfWar.handleStopTugOfWar}
        handleTugOfWarLoopNext={tugOfWar.handleTugOfWarLoopNext}
        dominoChainPlan={dominoChain.plan} dominoChainRunSeq={dominoChain.runSeq}
        dominoChainPaused={dominoChain.paused} dominoChainMuted={dominoChain.muted}
        dominoChainAutoLoop={dominoChain.autoLoop}
        dominoChainHud={dominoChain.hud} setDominoChainHud={dominoChain.setHud}
        onToggleDominoChainAutoLoop={() => dominoChain.setAutoLoop((v) => !v)}
        onToggleDominoChainPaused={() => dominoChain.setPaused((v) => !v)}
        onToggleDominoChainMuted={() => dominoChain.setMuted((v) => !v)}
        handleRestartDominoChain={dominoChain.handleRestartDominoChain}
        handleStopDominoChain={dominoChain.handleStopDominoChain}
        handleDominoChainLoopNext={dominoChain.handleDominoChainLoopNext}
        squeezeGatePlan={squeezeGate.plan} squeezeGateRunSeq={squeezeGate.runSeq}
        squeezeGatePaused={squeezeGate.paused} squeezeGateMuted={squeezeGate.muted}
        squeezeGateAutoLoop={squeezeGate.autoLoop}
        squeezeGateHud={squeezeGate.hud} setSqueezeGateHud={squeezeGate.setHud}
        onToggleSqueezeGateAutoLoop={() => squeezeGate.setAutoLoop((v) => !v)}
        onToggleSqueezeGatePaused={() => squeezeGate.setPaused((v) => !v)}
        onToggleSqueezeGateMuted={() => squeezeGate.setMuted((v) => !v)}
        handleRestartSqueezeGate={squeezeGate.handleRestartSqueezeGate}
        handleStopSqueezeGate={squeezeGate.handleStopSqueezeGate}
        handleSqueezeGateLoopNext={squeezeGate.handleSqueezeGateLoopNext}
        fragileBridgePlan={fragileBridge.plan} fragileBridgeRunSeq={fragileBridge.runSeq}
        fragileBridgePaused={fragileBridge.paused} fragileBridgeMuted={fragileBridge.muted}
        fragileBridgeAutoLoop={fragileBridge.autoLoop}
        fragileBridgeHud={fragileBridge.hud} setFragileBridgeHud={fragileBridge.setHud}
        onToggleFragileBridgeAutoLoop={() => fragileBridge.setAutoLoop((v) => !v)}
        onToggleFragileBridgePaused={() => fragileBridge.setPaused((v) => !v)}
        onToggleFragileBridgeMuted={() => fragileBridge.setMuted((v) => !v)}
        handleRestartFragileBridge={fragileBridge.handleRestartFragileBridge}
        handleStopFragileBridge={fragileBridge.handleStopFragileBridge}
        handleFragileBridgeLoopNext={fragileBridge.handleFragileBridgeLoopNext}
        rescueTeamPlan={rescueTeam.plan} rescueTeamRunSeq={rescueTeam.runSeq}
        rescueTeamPaused={rescueTeam.paused} rescueTeamMuted={rescueTeam.muted}
        rescueTeamAutoLoop={rescueTeam.autoLoop}
        rescueTeamHud={rescueTeam.hud} setRescueTeamHud={rescueTeam.setHud}
        onToggleRescueTeamAutoLoop={() => rescueTeam.setAutoLoop((v) => !v)}
        onToggleRescueTeamPaused={() => rescueTeam.setPaused((v) => !v)}
        onToggleRescueTeamMuted={() => rescueTeam.setMuted((v) => !v)}
        handleRestartRescueTeam={rescueTeam.handleRestartRescueTeam}
        handleStopRescueTeam={rescueTeam.handleStopRescueTeam}
        handleRescueTeamLoopNext={rescueTeam.handleRescueTeamLoopNext}
      />
      <StudioOverlays
        mode={st.mode} recordAspect={st.recordAspect} isRecordingVideo={st.isRecordingVideo} hideAllUiForLive={hideAllUiForLive}
        liveSettings={live.liveSettings} liveFocusedObj={live.liveFocusedObj} gateCount={st.telemetry.gateCount} nowPlayingTitle={music.nowPlayingTitle}
        birthdaySettings={extras.birthdaySettings} birthdayFinale={extras.birthdayFinale} spelling={st.spelling} spellingHud={st.spellingHud}
        globalLang={extras.globalLang} driverCtaMsg={extras.driverCtaMsg} rescueModeActive={extras.rescueModeActive} rescueSubtitle={extras.rescueSubtitle}
        activeViewerBadge={extras.activeViewerBadge} brandingSettings={extras.brandingSettings} eduPopup={edu.eduPopup} battleActive={st.battleSettings.active}
        adBillboardsConfig={st.adBillboardsConfig} autoRecStatus={battle.autoRecStatus} elimRace={challenges.elimRace} runSettings={st.runSettings} isTrackMode={st.studioModeState.sub === 'track'} toastMsg={toastMsg}
        setLiveSettings={live.setLiveSettings} setLiveModalOpen={live.setLiveModalOpen} setElimRace={challenges.setElimRace}
        setRunSettings={st.setRunSettings} handleToggleRecordVideo={rec.handleToggleRecordVideo}
      />
      <StudioPanelsHost
        mode={st.mode} setMode={st.setMode} mapName={st.mapName} hideAllUiForLive={hideAllUiForLive} isRecordingVideo={st.isRecordingVideo}
        visibility={st.visibility} setVisibility={st.setVisibility} visualOpen={st.visualOpen} setVisualOpen={st.setVisualOpen}
        audioOpen={st.audioOpen} setAudioOpen={st.setAudioOpen} setLiveModalOpen={live.setLiveModalOpen} setProOpen={st.setProOpen}
        setAdBillboardsOpen={st.setAdBillboardsOpen} setInfoOpen={st.setInfoOpen} setSaveMapOpen={st.setSaveMapOpen} setClipsOpen={rec.setClipsOpen}
        setHighlightReelOpen={rec.setHighlightReelOpen} adBillboardsConfig={st.adBillboardsConfig} liveSettings={live.liveSettings}
        quality={st.quality} setQuality={st.setQuality} audioSettings={st.audioSettings} setAudioSettings={st.setAudioSettings} uiHidden={st.uiHidden} setUiHidden={st.setUiHidden}
        recordAspect={st.recordAspect} setRecordAspect={st.setRecordAspect} recordResolution={st.recordResolution} setRecordResolution={st.setRecordResolution}
        videoClipCount={rec.videoClips.length} ecoMode={st.ecoMode} setEcoMode={st.setEcoMode} onLogout={onLogout} runSettings={st.runSettings} setRunSettings={st.setRunSettings}
        runPanelPos={st.runPanelPos} setRunPanelPos={st.setRunPanelPos} autoView={st.autoView} handleChangeAutoView={st.handleChangeAutoView}
        trackTargetObj={st.trackTargetObj} objects={st.objects} setObjects={st.setObjects} selectedObj={st.selectedObj} setSelectedId={st.setSelectedId} libraryObjects={library.libraryObjects}
        terrain={st.terrain} spelling={st.spelling} setSpelling={st.setSpelling} setSpellingHud={st.setSpellingHud} tourActorSelection={st.tourActorSelection} setTourActorSelection={st.setTourActorSelection}
        wordPlaylists={edu.wordPlaylists} quiz={edu.quiz} battleSettings={st.battleSettings} setBattleSettings={st.setBattleSettings}
        isMainRoblox={spawners.isMainRoblox} canBattleHero={spawners.canBattleHero} rivalRobloxCount={spawners.rivalRobloxCount}
        monsterCountInScene={spawners.monsterCountInScene} gankCountInScene={spawners.gankCountInScene} mainRobloxObj={spawners.mainRobloxObj}
        battleHeroSelection={st.battleHeroSelection} battleBatchStatus={battle.battleBatchStatus} mapSelection={st.mapSelection}
        telemetry={st.telemetry} cameraMode={st.cameraMode} setCameraMode={st.setCameraMode} lightMode={st.lightMode} turnSignal={st.turnSignal} setTurnSignal={st.setTurnSignal}
        isRecordingLayer={rec.isRecordingLayer} recordedLayers={rec.recordedLayers} setRecordedLayers={rec.setRecordedLayers}
        themeEffect={extras.themeEffect} setThemeEffect={extras.setThemeEffect} setHornPressed={st.setHornPressed} setHoverActive={st.setHoverActive}
        setTouchInput={st.setTouchInput} setStudioModeState={st.setStudioModeState} studioSubMode={st.studioModeState.sub} audioEngine={audioEngine} viewportRef={viewportRef}
        deactivateAllModesExcept={deactivateAllModesExcept} prepareRandomMapAndActor={maps.prepareRandomMapAndActor} showToast={showToast}
        handleQuickSave={maps.handleQuickSave} handleResetMap={maps.handleResetMap} handleResetLayout={handleResetLayout}
        handleToggleRecordVideo={rec.handleToggleRecordVideo} handleOpenThumbnailStudio={() => rec.handleOpenThumbnailStudio()} onOpenVideoGen={() => videoGen.setOpen(true)} onOpenVClip={() => setVclipOpen(true)}
        handleChangeWeaponForObject={objOps.handleChangeWeaponForObject} handleUndoTrackPoint={objOps.handleUndoTrackPoint} handleClearTrack={objOps.handleClearTrack}
        handleSavePlaylist={edu.handleSavePlaylist} handleDeletePlaylist={edu.handleDeletePlaylist} handleStartAutoTour={edu.handleStartAutoTour} handleToggleQuiz={edu.handleToggleQuiz}
        handleStartBattle={battle.handleStartBattle} handleStopBattle={battle.handleStopBattle} handleUseRobloxHero={spawners.handleUseRobloxHero}
        handleUseNinjaHero={spawners.handleUseNinjaHero} handleSpawnRivalRoblox={spawners.handleSpawnRivalRoblox} handleSpawnMonster={spawners.handleSpawnMonster}
        handleSpawnGankMotor={spawners.handleSpawnGankMotor} handleShuffleBattleZone={spawners.handleShuffleBattleZone} handleOneClickShort={battle.handleOneClickShort}
        handleStartBatchBattleShorts={battle.handleStartBatchBattleShorts} handleStopBatchBattleShorts={battle.handleStopBatchBattleShorts}
        handleStartObstacleChallenge={challenges.handleStartObstacleChallenge} handleStartPoliceChase={challenges.handleStartPoliceChase}
        handleStartEliminationRace={challenges.handleStartEliminationRace} handleStartConvoyEscape={challenges.handleStartConvoyEscape}
        handleStartMeleeDuel={challenges.handleStartMeleeDuel} handleSelectMap={maps.handleSelectMap} handleLoadPreset={maps.handleLoadPreset}
        handleSelectBattleHero={spawners.handleSelectBattleHero} handleSpawnBattleHero={spawners.handleSpawnBattleHero} handleResetBattleHeroRandom={spawners.handleResetBattleHeroRandom}
        handleUpdateObject={objOps.handleUpdateObject} handleHotSwapBuiltin={objOps.handleHotSwapBuiltin} handleHotSwapCustom={objOps.handleHotSwapCustom}
        handleDuplicateObj={objOps.handleDuplicateObj} handleArrayDuplicate={objOps.handleArrayDuplicate} handleSetVehicleRole={objOps.handleSetVehicleRole}
        handleDeleteObj={objOps.handleDeleteObj} handleCycleLight={handleCycleLight} handleToggleRecordLayer={rec.handleToggleRecordLayer}
        guessSoundActive={guessSoundActive} guessSoundTheme={guessSound.theme} guessSoundLang={guessSound.lang}
        guessSoundFormat={guessSound.format} guessSoundAutoLoop={guessSound.autoLoop}
        onGuessSoundTheme={guessSound.setTheme} onGuessSoundLang={guessSound.setLang} onGuessSoundFormat={guessSound.setFormat}
        onToggleGuessSoundAutoLoop={() => guessSound.setAutoLoop((v) => !v)}
        onStartGuessSound={guessSound.handleStartGuessSound} onStopGuessSound={guessSound.handleStopGuessSound}
        colorModeActive={colorModeActive} colorModeLang={colorMode.lang} colorModeFormat={colorMode.format}
        colorModeVehicle={colorMode.vehicleChoice} colorModeAutoLoop={colorMode.autoLoop}
        onColorModeLang={colorMode.setLang} onColorModeFormat={colorMode.setFormat}
        onColorModeVehicle={colorMode.setVehicleChoice} onToggleColorModeAutoLoop={() => colorMode.setAutoLoop((v) => !v)}
        onStartColorMode={colorMode.handleStartColorMode} onStopColorMode={colorMode.handleStopColorMode}
        garageMatchActive={garageMatchActive} garageMatchTheme={garageMatch.theme} garageMatchLang={garageMatch.lang}
        garageMatchFormat={garageMatch.format} garageMatchAutoLoop={garageMatch.autoLoop}
        onGarageMatchTheme={garageMatch.setTheme} onGarageMatchLang={garageMatch.setLang}
        onGarageMatchFormat={garageMatch.setFormat} onToggleGarageMatchAutoLoop={() => garageMatch.setAutoLoop((v) => !v)}
        onStartGarageMatch={garageMatch.handleStartGarageMatch} onStopGarageMatch={garageMatch.handleStopGarageMatch}
        convoyOrderActive={convoyOrderActive} convoyOrderSequenceMode={convoyOrder.sequenceMode} convoyOrderCustomText={convoyOrder.customText} convoyOrderLang={convoyOrder.lang}
        convoyOrderFormat={convoyOrder.format} convoyOrderAutoLoop={convoyOrder.autoLoop}
        onConvoyOrderSequenceMode={convoyOrder.setSequenceMode} onConvoyOrderCustomText={convoyOrder.setCustomText} onConvoyOrderLang={convoyOrder.setLang}
        onConvoyOrderFormat={convoyOrder.setFormat} onToggleConvoyOrderAutoLoop={() => convoyOrder.setAutoLoop((v) => !v)}
        onStartConvoyOrder={convoyOrder.handleStartConvoyOrder} onStopConvoyOrder={convoyOrder.handleStopConvoyOrder}
        shadowQuizActive={shadowQuizActive} shadowQuizTheme={shadowQuiz.theme} shadowQuizLang={shadowQuiz.lang}
        shadowQuizFormat={shadowQuiz.format} shadowQuizAutoLoop={shadowQuiz.autoLoop}
        onShadowQuizTheme={shadowQuiz.setTheme} onShadowQuizLang={shadowQuiz.setLang}
        onShadowQuizFormat={shadowQuiz.setFormat} onToggleShadowQuizAutoLoop={() => shadowQuiz.setAutoLoop((v) => !v)}
        onStartShadowQuiz={shadowQuiz.handleStartShadowQuiz} onStopShadowQuiz={shadowQuiz.handleStopShadowQuiz}
        crashRaceActive={crashRaceActive} crashRaceHeroAssetId={crashRace.heroAssetId}
        crashRaceMapId={crashRace.mapId} crashRaceAspect={crashRace.aspect} crashRaceLang={crashRace.lang}
        crashRaceVariant={crashRace.variant} crashRaceEduCategory={crashRace.eduCategory} crashRaceAutoLoop={crashRace.autoLoop}
        onCrashRaceHero={crashRace.setHeroAssetId} onCrashRaceMap={crashRace.setMapId}
        onCrashRaceAspect={crashRace.setAspect} onCrashRaceLang={crashRace.setLang}
        onCrashRaceVariant={crashRace.setVariant} onCrashRaceEduCategory={crashRace.setEduCategory}
        onToggleCrashRaceAutoLoop={() => crashRace.setAutoLoop((v) => !v)}
        onStartCrashRace={crashRace.handleStartCrashRace} onStopCrashRace={crashRace.handleStopCrashRace}
        escapeRunActive={escapeRunActive} escapeRunHeroAssetId={escapeRun.heroAssetId}
        escapeRunMapId={escapeRun.mapId} escapeRunChaserKind={escapeRun.chaserKind}
        escapeRunAspect={escapeRun.aspect} escapeRunLang={escapeRun.lang}
        escapeRunAutoLoop={escapeRun.autoLoop}
        onEscapeRunHero={escapeRun.setHeroAssetId} onEscapeRunMap={escapeRun.setMapId}
        onEscapeRunChaser={escapeRun.setChaserKind} onEscapeRunAspect={escapeRun.setAspect}
        onEscapeRunLang={escapeRun.setLang}
        onToggleEscapeRunAutoLoop={() => escapeRun.setAutoLoop((v) => !v)}
        onStartEscapeRun={escapeRun.handleStartEscapeRun} onStopEscapeRun={escapeRun.handleStopEscapeRun}
        tugOfWarActive={tugOfWarActive} tugOfWarHeroAssetId={tugOfWar.heroAssetId}
        tugOfWarRivalAssetId={tugOfWar.rivalAssetId} tugOfWarMapId={tugOfWar.mapId}
        tugOfWarFormat={tugOfWar.format} tugOfWarClashStyle={tugOfWar.clashStyle}
        tugOfWarAspect={tugOfWar.aspect} tugOfWarLang={tugOfWar.lang}
        tugOfWarAutoLoop={tugOfWar.autoLoop}
        onTugOfWarHero={tugOfWar.setHeroAssetId} onTugOfWarRival={tugOfWar.setRivalAssetId}
        onTugOfWarMap={tugOfWar.setMapId} onTugOfWarFormat={tugOfWar.setFormat}
        onTugOfWarClashStyle={tugOfWar.setClashStyle} onTugOfWarAspect={tugOfWar.setAspect}
        onTugOfWarLang={tugOfWar.setLang}
        onToggleTugOfWarAutoLoop={() => tugOfWar.setAutoLoop((v) => !v)}
        onStartTugOfWar={tugOfWar.handleStartTugOfWar} onStopTugOfWar={tugOfWar.handleStopTugOfWar}
        dominoChainActive={dominoChainActive} dominoChainHeroAssetId={dominoChain.heroAssetId}
        dominoChainPattern={dominoChain.pattern} dominoChainCount={dominoChain.dominoCount}
        dominoChainMapId={dominoChain.mapId} dominoChainAspect={dominoChain.aspect}
        dominoChainLang={dominoChain.lang} dominoChainAutoLoop={dominoChain.autoLoop}
        onDominoChainHero={dominoChain.setHeroAssetId} onDominoChainPattern={dominoChain.setPattern}
        onDominoChainCount={dominoChain.setDominoCount} onDominoChainMap={dominoChain.setMapId}
        onDominoChainAspect={dominoChain.setAspect} onDominoChainLang={dominoChain.setLang}
        onToggleDominoChainAutoLoop={() => dominoChain.setAutoLoop((v) => !v)}
        onStartDominoChain={dominoChain.handleStartDominoChain} onStopDominoChain={dominoChain.handleStopDominoChain}
        squeezeGateActive={squeezeGateActive} squeezeGateStyle={squeezeGate.style}
        squeezeGateVehicleCount={squeezeGate.vehicleCount} squeezeGateMapId={squeezeGate.mapId}
        squeezeGateAspect={squeezeGate.aspect} squeezeGateLang={squeezeGate.lang}
        squeezeGateAutoLoop={squeezeGate.autoLoop}
        onSqueezeGateStyle={squeezeGate.setStyle} onSqueezeGateVehicleCount={squeezeGate.setVehicleCount}
        onSqueezeGateMap={squeezeGate.setMapId} onSqueezeGateAspect={squeezeGate.setAspect}
        onSqueezeGateLang={squeezeGate.setLang}
        onToggleSqueezeGateAutoLoop={() => squeezeGate.setAutoLoop((v) => !v)}
        onStartSqueezeGate={squeezeGate.handleStartSqueezeGate} onStopSqueezeGate={squeezeGate.handleStopSqueezeGate}
        fragileBridgeActive={fragileBridgeActive} fragileBridgeSurface={fragileBridge.surfaceKind}
        fragileBridgeMapId={fragileBridge.mapId} fragileBridgeAspect={fragileBridge.aspect}
        fragileBridgeLang={fragileBridge.lang} fragileBridgeAutoLoop={fragileBridge.autoLoop}
        onFragileBridgeSurface={fragileBridge.setSurfaceKind} onFragileBridgeMap={fragileBridge.setMapId}
        onFragileBridgeAspect={fragileBridge.setAspect} onFragileBridgeLang={fragileBridge.setLang}
        onToggleFragileBridgeAutoLoop={() => fragileBridge.setAutoLoop((v) => !v)}
        onStartFragileBridge={fragileBridge.handleStartFragileBridge} onStopFragileBridge={fragileBridge.handleStopFragileBridge}
        rescueTeamActive={rescueTeamActive}
        rescueTeamMapId={rescueTeam.mapId} rescueTeamAspect={rescueTeam.aspect}
        rescueTeamLang={rescueTeam.lang} rescueTeamAutoLoop={rescueTeam.autoLoop}
        onRescueTeamMap={rescueTeam.setMapId}
        onRescueTeamAspect={rescueTeam.setAspect} onRescueTeamLang={rescueTeam.setLang}
        onToggleRescueTeamAutoLoop={() => rescueTeam.setAutoLoop((v) => !v)}
        onStartRescueTeam={rescueTeam.handleStartRescueTeam} onStopRescueTeam={rescueTeam.handleStopRescueTeam}
      />
      <StudioModalsHost
        visualOpen={st.visualOpen} setVisualOpen={st.setVisualOpen} audioOpen={st.audioOpen} setAudioOpen={st.setAudioOpen}
        liveModalOpen={live.liveModalOpen} setLiveModalOpen={live.setLiveModalOpen} adBillboardsOpen={st.adBillboardsOpen} setAdBillboardsOpen={st.setAdBillboardsOpen}
        proOpen={st.proOpen} setProOpen={st.setProOpen} infoOpen={st.infoOpen} setInfoOpen={st.setInfoOpen} saveMapOpen={st.saveMapOpen} setSaveMapOpen={st.setSaveMapOpen}
        clipsOpen={rec.clipsOpen} setClipsOpen={rec.setClipsOpen} thumbStudioOpen={rec.thumbStudioOpen} setThumbStudioOpen={rec.setThumbStudioOpen}
        highlightReelOpen={rec.highlightReelOpen} setHighlightReelOpen={rec.setHighlightReelOpen} visual={st.visual} setVisual={st.setVisual}
        liveSettings={live.liveSettings} setLiveSettings={live.setLiveSettings} audioSettings={st.audioSettings} setAudioSettings={st.setAudioSettings}
        musicTracks={music.musicTracks} activeTrackIdx={music.activeTrackIdx} musicPlaying={music.musicPlaying} rescanningMusic={music.rescanningMusic}
        sfxStats={music.sfxStats} rescanningSfx={music.rescanningSfx} adBillboardsConfig={st.adBillboardsConfig} setAdBillboardsConfig={st.setAdBillboardsConfig}
        setAdBillboardsResetNonce={st.setAdBillboardsResetNonce} adValidationReport={st.adValidationReport} globalLang={extras.globalLang} setGlobalLang={extras.setGlobalLang}
        phonicsMode={extras.phonicsMode} setPhonicsMode={extras.setPhonicsMode} cartoonEyes={extras.cartoonEyes} setCartoonEyes={extras.setCartoonEyes}
        countingDropActive={extras.countingDropActive} setCountingDropActive={extras.setCountingDropActive} rescueModeActive={extras.rescueModeActive} setRescueModeActive={extras.setRescueModeActive}
        setRescueSubtitle={extras.setRescueSubtitle} themeEffect={extras.themeEffect} setThemeEffect={extras.setThemeEffect}
        birthdaySettings={extras.birthdaySettings} setBirthdaySettings={extras.setBirthdaySettings} setDriverCtaMsg={extras.setDriverCtaMsg}
        ctaTimerRef={extras.ctaTimerRef} recordKeyframeRef={recordKeyframeRef} batchStatus={director.batchStatus}
        directorRecording={director.directorRecording} directorPlaying={director.directorPlaying} directorKeyframeCount={director.directorKeyframeCount}
        loadedScript={director.loadedScript} chatQueue={extras.chatQueue} setChatQueue={extras.setChatQueue}
        brandingSettings={extras.brandingSettings} setBrandingSettings={extras.setBrandingSettings} runtimePlugins={extras.runtimePlugins}
        wizardState={library.wizardState} setWizardState={library.setWizardState} mapName={st.mapName} videoClips={rec.videoClips} setVideoClips={rec.setVideoClips}
        thumbStudioTarget={rec.thumbStudioTarget} recordAspect={st.recordAspect} spelling={st.spelling} setSpelling={st.setSpelling} objects={st.objects}
        highlightEvents={rec.highlightEvents} setHighlightEvents={rec.setHighlightEvents} setMode={st.setMode} setRunSettings={st.setRunSettings} setBrush={st.setBrush}
        audioEngine={audioEngine} viewportRef={viewportRef} deactivateAllModesExcept={deactivateAllModesExcept} showToast={showToast}
        handleAddMusicTracks={music.handleAddMusicTracks} handleRescanMusicFolder={music.handleRescanMusicFolder} handleRemoveTrack={music.handleRemoveTrack}
        handleSelectTrack={music.handleSelectTrack} handleToggleMusicPlay={music.handleToggleMusicPlay} handleNextTrack={music.handleNextTrack}
        handlePrevTrack={music.handlePrevTrack} handleRescanSfxFolder={music.handleRescanSfxFolder} handleLoadKidsPreset={live.handleLoadKidsPreset}
        handleCaptureThumbnail1080={rec.handleCaptureThumbnail1080} handleSpawnGarageSet={extras.handleSpawnGarageSet} handleSpawnPlaygroundSet={extras.handleSpawnPlaygroundSet}
        handleOpenThumbnailStudio={rec.handleOpenThumbnailStudio} handleStartBatchShorts={director.handleStartBatchShorts} stopBatchShorts={director.stopBatchShorts}
        handleToggleDirectorRecord={director.handleToggleDirectorRecord} handleExportDirectorScript={director.handleExportDirectorScript}
        handleImportDirectorScript={director.handleImportDirectorScript} handlePlayDirectorScript={director.handlePlayDirectorScript}
        handleAddChatCommands={extras.handleAddChatCommands} handlePopNextChat={extras.handlePopNextChat} handleApplyThemePack={extras.handleApplyThemePack}
        handleExportThemePackZip={extras.handleExportThemePackZip} handleImportThemePackZip={extras.handleImportThemePackZip}
        handleRefreshRuntimePlugins={extras.handleRefreshRuntimePlugins} handleLoadRuntimePlugin={extras.handleLoadRuntimePlugin}
        handleConfirmImportWizard={library.handleConfirmImportWizard} handleSaveMapSlot={maps.handleSaveMapSlot}
      />
      <VideoGeneratorModal
        open={videoGen.open}
        defaultAspect={st.recordAspect}
        defaultLang={extras.globalLang === 'id' ? 'id' : 'en'}
        isGenerating={videoGen.running}
        onStart={(cfg) => void videoGen.start(cfg)}
        onStartBatch={(jobs) => void videoGen.startBatch(jobs)}
        onClose={() => videoGen.setOpen(false)}
      />
      <VideoGenProgressCard progress={videoGen.progress} onCancel={videoGen.cancel} onDismiss={videoGen.dismiss} />
      {vclipOpen && <VClipStudioView onClose={() => setVclipOpen(false)} />}
    </div>
  );
}
