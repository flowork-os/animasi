import { useRef, useState } from 'react';
import { SpellingControls } from './SpellingPanel.tsx';
import { BattleControls } from './BattlePanel.tsx';
import { ColorModePanel } from './ColorModePanel.tsx';
import { GarageMatchPanel } from './GarageMatchPanel.tsx';
import { ConvoyOrderPanel } from './ConvoyOrderPanel.tsx';
import { ShowStudioPanel } from './crashRace/ShowStudioPanel.tsx';
import { GuessSoundPanel } from './GuessSoundPanel.tsx';
import { ShadowQuizPanel } from './ShadowQuizPanel.tsx';
import {
  AUTO_SUB_TABS,
  MANUAL_SUB_TABS,
  loadSavedModeState,
  persistModeState,
  type AutoSubMode,
  type AutoViewMode,
  type ManualSubMode,
  type SavedModeState,
  type StudioMainMode,
  type StudioSubMode,
} from './runPanel/modeConfig.ts';
import type { RunPanelProps } from './runPanel/types.ts';
import { RunPanelChrome } from './runPanel/RunPanelChrome.tsx';
import { AutoViewStrip } from './runPanel/AutoViewStrip.tsx';
import { BattleHeroPicker, MapPicker, TourActorPicker, WeaponPicker } from './runPanel/SharedPickers.tsx';
import { FreePlaySection, TrackRunSection } from './runPanel/ModeSections.tsx';

export type { StudioMainMode, ManualSubMode, AutoSubMode, StudioSubMode, AutoViewMode };
export { loadSavedModeState };

export function RunPanel(props: RunPanelProps) {
  const {
    run, waypointCount, targetName, targetAssetId, targetWeaponOverride, secondaryTargetName,
    pos, onMovePos, onUpdate, onStartFreePlay, onStartTrackRun, autoView = 'follow',
    onChangeAutoView, onChangeTargetWeapon, onUndoPoint, onClearTrack, onResetRunVehicles,
    spelling, playlists, quiz, tourActors, onSpellingUpdate, onSpawnTourActor, onStartSpelling, onStopSpelling,
    onSavePlaylist, onDeletePlaylist, onStartAutoTour, onToggleQuiz, battle,
    isMainRoblox = false, canBattleHero = false, rivalCountInScene = 0,
    monsterCountInScene = 0, gankCountInScene = 0, onBattleUpdate, onStartBattle,
    onStopBattle, onUseRobloxHero, onUseNinjaHero, onSpawnRival, onSpawnMonster, onSpawnGank,
    onShuffleZone, onOneClickShort, onStartBatchBattleShorts, onStopBatchBattleShorts,
    battleBatchStatus, recordResolution, onChangeRecordResolution, recordAspect,
    onChangeRecordAspect, onOpenAudioPanel, onModeChange, currentMapPresetId,
    mapSelection = 'random', onSelectMap, onLoadPreset, battleHeroId,
    battleHeroSelection = 'random', onSelectBattleHero, onSpawnBattleHero,
    onResetBattleHeroRandom, guessSoundActive = false, guessSoundTheme = 'mixed',
    guessSoundLang = 'id', guessSoundFormat = 'short_9_16', guessSoundAutoLoop = true,
    onGuessSoundTheme, onGuessSoundLang, onGuessSoundFormat, onToggleGuessSoundAutoLoop,
    onStartGuessSound, onStopGuessSound,
    colorModeActive = false, colorModeLang = 'id', colorModeFormat = 'short_9_16',
    colorModeVehicle = 'random', colorModeAutoLoop = true,
    onColorModeLang, onColorModeFormat, onColorModeVehicle, onToggleColorModeAutoLoop,
    onStartColorMode, onStopColorMode,
    garageMatchActive = false, garageMatchTheme = 'role', garageMatchLang = 'id',
    garageMatchFormat = 'short_9_16', garageMatchAutoLoop = true,
    onGarageMatchTheme, onGarageMatchLang, onGarageMatchFormat,
    onToggleGarageMatchAutoLoop, onStartGarageMatch, onStopGarageMatch,
    convoyOrderActive = false, convoyOrderSequenceMode = 'numbers_10', convoyOrderCustomText = 'GAJAH', convoyOrderLang = 'id',
    convoyOrderFormat = 'short_9_16', convoyOrderAutoLoop = true,
    onConvoyOrderSequenceMode, onConvoyOrderCustomText, onConvoyOrderLang, onConvoyOrderFormat,
    onToggleConvoyOrderAutoLoop, onStartConvoyOrder, onStopConvoyOrder,
    shadowQuizActive = false, shadowQuizTheme = 'mixed', shadowQuizLang = 'id',
    shadowQuizFormat = 'short_9_16', shadowQuizAutoLoop = true,
    onShadowQuizTheme, onShadowQuizLang, onShadowQuizFormat,
    onToggleShadowQuizAutoLoop, onStartShadowQuiz, onStopShadowQuiz,
    crashRaceActive = false, crashRaceHeroAssetId = 'supercar_svj', crashRaceMapId,
    crashRaceAspect = '16:9', crashRaceLang = 'id',
    crashRaceVariant = 'stunt', crashRaceEduCategory = 'mixed', crashRaceAutoLoop = true,
    onCrashRaceHero, onCrashRaceMap, onCrashRaceAspect, onCrashRaceLang,
    onCrashRaceVariant, onCrashRaceEduCategory, onToggleCrashRaceAutoLoop,
    onStartCrashRace, onStopCrashRace,
    escapeRunActive = false, escapeRunHeroAssetId = 'supercar_svj', escapeRunMapId,
    escapeRunChaserKind = 'random', escapeRunAspect = '16:9', escapeRunLang = 'id',
    escapeRunAutoLoop = true,
    onEscapeRunHero, onEscapeRunMap, onEscapeRunChaser, onEscapeRunAspect, onEscapeRunLang,
    onToggleEscapeRunAutoLoop, onStartEscapeRun, onStopEscapeRun,
    tugOfWarActive = false, tugOfWarHeroAssetId = 'monster_truck', tugOfWarRivalAssetId = 'tank_abrams',
    tugOfWarMapId, tugOfWarFormat = 'tournament', tugOfWarClashStyle = 'tug',
    tugOfWarAspect = '16:9', tugOfWarLang = 'id', tugOfWarAutoLoop = true,
    onTugOfWarHero, onTugOfWarRival, onTugOfWarMap, onTugOfWarFormat, onTugOfWarClashStyle,
    onTugOfWarAspect, onTugOfWarLang, onToggleTugOfWarAutoLoop, onStartTugOfWar, onStopTugOfWar,
    dominoChainActive = false, dominoChainHeroAssetId = 'supercar_svj', dominoChainPattern = 'curve_s',
    dominoChainCount = 64, dominoChainMapId, dominoChainAspect = '16:9', dominoChainLang = 'id',
    dominoChainAutoLoop = true,
    onDominoChainHero, onDominoChainPattern, onDominoChainCount, onDominoChainMap,
    onDominoChainAspect, onDominoChainLang, onToggleDominoChainAutoLoop, onStartDominoChain, onStopDominoChain,
    squeezeGateActive = false, squeezeGateStyle = 'mixed', squeezeGateVehicleCount = 6,
    squeezeGateMapId, squeezeGateAspect = '9:16', squeezeGateLang = 'id', squeezeGateAutoLoop = true,
    onSqueezeGateStyle, onSqueezeGateVehicleCount, onSqueezeGateMap, onSqueezeGateAspect,
    onSqueezeGateLang, onToggleSqueezeGateAutoLoop, onStartSqueezeGate, onStopSqueezeGate,
    fragileBridgeActive = false, fragileBridgeSurface = 'water', fragileBridgeMapId,
    fragileBridgeAspect = '9:16', fragileBridgeLang = 'id', fragileBridgeAutoLoop = true,
    onFragileBridgeSurface, onFragileBridgeMap, onFragileBridgeAspect, onFragileBridgeLang,
    onToggleFragileBridgeAutoLoop, onStartFragileBridge, onStopFragileBridge,
    rescueTeamActive = false, rescueTeamMapId,
    rescueTeamAspect = '9:16', rescueTeamLang = 'id', rescueTeamAutoLoop = true,
    onRescueTeamMap, onRescueTeamAspect, onRescueTeamLang,
    onToggleRescueTeamAutoLoop, onStartRescueTeam, onStopRescueTeam,
  } = props;

  const [collapsed, setCollapsed] = useState(false);
  const [modeState, setModeState] = useState<SavedModeState>(loadSavedModeState);
  const dragRef = useRef<{ ox: number; oy: number } | null>(null);

  const mainMode = modeState.main;
  const activeTab: StudioSubMode = mainMode === 'manual' ? modeState.manualSub : modeState.autoSub;

  const syncBattleControlFor = (nextMain: StudioMainMode, nextSub: StudioSubMode) => {
    if (!onBattleUpdate || !battle || nextSub !== 'battle') return;
    if (nextMain === 'manual') {
      if (!battle.manualControl) {
        onBattleUpdate({
          manualControl: true,
          cameraPreset: battle.cameraPreset === 'sniper' ? 'sniper' : 'follow',
        });
      }
    } else if (battle.manualControl) {
      onBattleUpdate({ manualControl: false });
    }
  };

  const selectMainMode = (nextMain: StudioMainMode) => {
    const nextState: SavedModeState = { ...modeState, main: nextMain };
    setModeState(nextState);
    setCollapsed(false);
    persistModeState(nextState);
    const nextSub = nextMain === 'manual' ? nextState.manualSub : nextState.autoSub;
    onModeChange?.(nextMain, nextSub);
    syncBattleControlFor(nextMain, nextSub);
  };

  const selectSubMode = (nextMain: StudioMainMode, nextSub: StudioSubMode) => {
    const nextState: SavedModeState =
      nextMain === 'manual'
        ? { ...modeState, main: 'manual', manualSub: nextSub as ManualSubMode }
        : { ...modeState, main: 'auto', autoSub: nextSub as AutoSubMode };
    setModeState(nextState);
    setCollapsed(false);
    persistModeState(nextState);
    onModeChange?.(nextMain, nextSub);
    syncBattleControlFor(nextMain, nextSub);
  };

  const onHeaderPointerDown = (e: React.PointerEvent) => {
    dragRef.current = { ox: e.clientX - pos.x, oy: e.clientY - pos.y };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onHeaderPointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const nx = Math.max(8, Math.min(window.innerWidth - 296, e.clientX - dragRef.current.ox));
    const ny = Math.max(60, Math.min(window.innerHeight - 100, e.clientY - dragRef.current.oy));
    onMovePos({ x: nx, y: ny });
  };

  const activeSubList = mainMode === 'manual' ? MANUAL_SUB_TABS : AUTO_SUB_TABS;
  const currentMeta = activeSubList.find((t) => t.id === activeTab) ?? activeSubList[0];
  const curIdx = Math.max(0, activeSubList.findIndex((t) => t.id === activeTab));

  return (
    <section
      style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
      aria-label="Menu Mode Studio"
      className={`fixed z-25 w-[280px] rounded-xl border border-slate-500/30 shadow-xl pointer-events-auto transition-opacity ${
        run.subtle ? 'bg-[#0d131c]/60 opacity-80 hover:opacity-100' : 'bg-[#0d131c]/94'
      }`}
    >
      <RunPanelChrome
        mainMode={mainMode} activeTab={activeTab} currentMeta={currentMeta}
        subtle={Boolean(run.subtle)} collapsed={collapsed}
        onPointerDown={onHeaderPointerDown} onPointerMove={onHeaderPointerMove}
        onPointerUp={() => { dragRef.current = null; }}
        onToggleSubtle={() => onUpdate({ subtle: !run.subtle })}
        onToggleCollapsed={() => setCollapsed((c) => !c)}
        onSelectMainMode={selectMainMode} onSelectSubMode={selectSubMode}
        onCycleSubMode={(delta) => selectSubMode(mainMode, activeSubList[(curIdx + delta + activeSubList.length) % activeSubList.length].id)}
      />

      {!collapsed && (
        <div className="p-2.5 space-y-2.5 overflow-y-auto studio-scroll max-h-[calc(100vh-195px)]">
          {mainMode === 'auto' && onChangeAutoView && (
            <AutoViewStrip autoView={autoView} battle={battle} onChangeAutoView={onChangeAutoView} onBattleUpdate={onBattleUpdate} onShuffleZone={onShuffleZone} />
          )}
          <p className="text-[10px] leading-snug text-slate-300 bg-slate-900/75 border border-slate-700/45 rounded-md px-2 py-1.5">{currentMeta.hint}</p>
          <MapPicker currentMapPresetId={currentMapPresetId} mapSelection={mapSelection} onSelectMap={onSelectMap} onLoadPreset={onLoadPreset} />
          {mainMode === 'auto' && activeTab !== 'battle' && activeTab !== 'crash_race' && activeTab !== 'guess_sound' && activeTab !== 'shadow_quiz' && activeTab !== 'colors' && activeTab !== 'garage_match' && activeTab !== 'convoy_order' && spelling && onSpellingUpdate && (
            <TourActorPicker spelling={spelling} tourActors={tourActors ?? []} onSpellingUpdate={onSpellingUpdate} onSpawnTourActor={onSpawnTourActor} />
          )}
          {activeTab === 'crash_race' && onCrashRaceHero && onCrashRaceMap && onCrashRaceAspect && onCrashRaceLang && onStartCrashRace && onStopCrashRace && (
            <ShowStudioPanel
              crashRaceActive={crashRaceActive}
              crashRaceHeroAssetId={crashRaceHeroAssetId}
              crashRaceMapId={crashRaceMapId ?? (currentMapPresetId || 'mega_ramp')}
              crashRaceAspect={crashRaceAspect}
              crashRaceLang={crashRaceLang}
              crashRaceVariant={crashRaceVariant}
              crashRaceEduCategory={crashRaceEduCategory}
              crashRaceAutoLoop={crashRaceAutoLoop}
              onCrashRaceHero={onCrashRaceHero}
              onCrashRaceMap={onCrashRaceMap}
              onCrashRaceAspect={onCrashRaceAspect}
              onCrashRaceLang={onCrashRaceLang}
              onCrashRaceVariant={onCrashRaceVariant}
              onCrashRaceEduCategory={onCrashRaceEduCategory}
              onToggleCrashRaceAutoLoop={onToggleCrashRaceAutoLoop}
              onStartCrashRace={onStartCrashRace}
              onStopCrashRace={onStopCrashRace}
              escapeRunActive={escapeRunActive}
              escapeRunHeroAssetId={escapeRunHeroAssetId}
              escapeRunMapId={escapeRunMapId ?? (currentMapPresetId || 'mega_ramp')}
              escapeRunChaserKind={escapeRunChaserKind}
              escapeRunAspect={escapeRunAspect}
              escapeRunLang={escapeRunLang}
              escapeRunAutoLoop={escapeRunAutoLoop}
              onEscapeRunHero={onEscapeRunHero}
              onEscapeRunMap={onEscapeRunMap}
              onEscapeRunChaser={onEscapeRunChaser}
              onEscapeRunAspect={onEscapeRunAspect}
              onEscapeRunLang={onEscapeRunLang}
              onToggleEscapeRunAutoLoop={onToggleEscapeRunAutoLoop}
              onStartEscapeRun={onStartEscapeRun}
              onStopEscapeRun={onStopEscapeRun}
              tugOfWarActive={tugOfWarActive}
              tugOfWarHeroAssetId={tugOfWarHeroAssetId}
              tugOfWarRivalAssetId={tugOfWarRivalAssetId}
              tugOfWarMapId={tugOfWarMapId ?? (currentMapPresetId || 'mega_ramp')}
              tugOfWarFormat={tugOfWarFormat}
              tugOfWarClashStyle={tugOfWarClashStyle}
              tugOfWarAspect={tugOfWarAspect}
              tugOfWarLang={tugOfWarLang}
              tugOfWarAutoLoop={tugOfWarAutoLoop}
              onTugOfWarHero={onTugOfWarHero}
              onTugOfWarRival={onTugOfWarRival}
              onTugOfWarMap={onTugOfWarMap}
              onTugOfWarFormat={onTugOfWarFormat}
              onTugOfWarClashStyle={onTugOfWarClashStyle}
              onTugOfWarAspect={onTugOfWarAspect}
              onTugOfWarLang={onTugOfWarLang}
              onToggleTugOfWarAutoLoop={onToggleTugOfWarAutoLoop}
              onStartTugOfWar={onStartTugOfWar}
              onStopTugOfWar={onStopTugOfWar}
              dominoChainActive={dominoChainActive}
              dominoChainHeroAssetId={dominoChainHeroAssetId}
              dominoChainPattern={dominoChainPattern}
              dominoChainCount={dominoChainCount}
              dominoChainMapId={dominoChainMapId ?? (currentMapPresetId || 'mega_ramp')}
              dominoChainAspect={dominoChainAspect}
              dominoChainLang={dominoChainLang}
              dominoChainAutoLoop={dominoChainAutoLoop}
              onDominoChainHero={onDominoChainHero}
              onDominoChainPattern={onDominoChainPattern}
              onDominoChainCount={onDominoChainCount}
              onDominoChainMap={onDominoChainMap}
              onDominoChainAspect={onDominoChainAspect}
              onDominoChainLang={onDominoChainLang}
              onToggleDominoChainAutoLoop={onToggleDominoChainAutoLoop}
              onStartDominoChain={onStartDominoChain}
              onStopDominoChain={onStopDominoChain}
              squeezeGateActive={squeezeGateActive}
              squeezeGateStyle={squeezeGateStyle}
              squeezeGateVehicleCount={squeezeGateVehicleCount}
              squeezeGateMapId={squeezeGateMapId ?? (currentMapPresetId || 'mega_ramp')}
              squeezeGateAspect={squeezeGateAspect}
              squeezeGateLang={squeezeGateLang}
              squeezeGateAutoLoop={squeezeGateAutoLoop}
              onSqueezeGateStyle={onSqueezeGateStyle}
              onSqueezeGateVehicleCount={onSqueezeGateVehicleCount}
              onSqueezeGateMap={onSqueezeGateMap}
              onSqueezeGateAspect={onSqueezeGateAspect}
              onSqueezeGateLang={onSqueezeGateLang}
              onToggleSqueezeGateAutoLoop={onToggleSqueezeGateAutoLoop}
              onStartSqueezeGate={onStartSqueezeGate}
              onStopSqueezeGate={onStopSqueezeGate}
              fragileBridgeActive={fragileBridgeActive}
              fragileBridgeSurface={fragileBridgeSurface}
              fragileBridgeMapId={fragileBridgeMapId ?? (currentMapPresetId || 'mega_ramp')}
              fragileBridgeAspect={fragileBridgeAspect}
              fragileBridgeLang={fragileBridgeLang}
              fragileBridgeAutoLoop={fragileBridgeAutoLoop}
              onFragileBridgeSurface={onFragileBridgeSurface}
              onFragileBridgeMap={onFragileBridgeMap}
              onFragileBridgeAspect={onFragileBridgeAspect}
              onFragileBridgeLang={onFragileBridgeLang}
              onToggleFragileBridgeAutoLoop={onToggleFragileBridgeAutoLoop}
              onStartFragileBridge={onStartFragileBridge}
              onStopFragileBridge={onStopFragileBridge}
              rescueTeamActive={rescueTeamActive}
              rescueTeamMapId={rescueTeamMapId ?? (currentMapPresetId || 'mega_ramp')}
              rescueTeamAspect={rescueTeamAspect}
              rescueTeamLang={rescueTeamLang}
              rescueTeamAutoLoop={rescueTeamAutoLoop}
              onRescueTeamMap={onRescueTeamMap}
              onRescueTeamAspect={onRescueTeamAspect}
              onRescueTeamLang={onRescueTeamLang}
              onToggleRescueTeamAutoLoop={onToggleRescueTeamAutoLoop}
              onStartRescueTeam={onStartRescueTeam}
              onStopRescueTeam={onStopRescueTeam}
            />
          )}
          {(activeTab === 'play' || activeTab === 'battle') && (
            <div className="space-y-0.5 text-[11px] text-slate-300">
              <div className="truncate">Utama: <span className="font-semibold text-emerald-300">{targetName ?? 'Karakter Utama'}</span></div>
              {secondaryTargetName && <div className="truncate">Ke-2: <span className="font-semibold text-sky-300">{secondaryTargetName}</span></div>}
            </div>
          )}
          {activeTab === 'play' && (
            <FreePlaySection run={run} targetAssetId={targetAssetId} targetWeaponOverride={targetWeaponOverride} onChangeTargetWeapon={onChangeTargetWeapon} onStartFreePlay={onStartFreePlay} onUpdate={onUpdate} />
          )}
          {activeTab === 'battle' && (
            <div className="space-y-2">
              <BattleHeroPicker tourActors={tourActors} battleHeroId={battleHeroId} battleHeroSelection={battleHeroSelection} onSelectBattleHero={onSelectBattleHero} onSpawnBattleHero={onSpawnBattleHero} onResetBattleHeroRandom={onResetBattleHeroRandom} />
              <WeaponPicker targetAssetId={targetAssetId} targetWeaponOverride={targetWeaponOverride} onChangeTargetWeapon={onChangeTargetWeapon} />
              {battle && onBattleUpdate && onStartBattle && onStopBattle && onUseRobloxHero && onSpawnRival && (
                <BattleControls
                  isMainRoblox={isMainRoblox} canBattleHero={canBattleHero} battle={battle}
                  rivalCountInScene={rivalCountInScene} monsterCountInScene={monsterCountInScene} gankCountInScene={gankCountInScene}
                  onUpdate={onBattleUpdate} onStartBattle={onStartBattle} onStopBattle={onStopBattle}
                  onUseRobloxHero={onUseRobloxHero} onUseNinjaHero={onUseNinjaHero} onSpawnRival={onSpawnRival}
                  onSpawnMonster={onSpawnMonster} onSpawnGank={onSpawnGank} onShuffleZone={onShuffleZone}
                  onOneClickShort={onOneClickShort} onStartBatchShorts={onStartBatchBattleShorts} onStopBatchShorts={onStopBatchBattleShorts}
                  batchStatus={battleBatchStatus} recordResolution={recordResolution} onChangeRecordResolution={onChangeRecordResolution}
                  recordAspect={recordAspect} onChangeRecordAspect={onChangeRecordAspect} onOpenAudioPanel={onOpenAudioPanel}
                  lockedControlMode={mainMode} hideCameraStrip={mainMode === 'auto'}
                />
              )}
            </div>
          )}
          {(activeTab === 'spell' || activeTab === 'az' || activeTab === 'shapes' || activeTab === 'quiz') &&
            spelling && playlists && quiz && onSpellingUpdate && onStartSpelling && onStopSpelling && onSavePlaylist && onDeletePlaylist && onStartAutoTour && onToggleQuiz && (
              <SpellingControls
                spelling={spelling} playlists={playlists} quiz={quiz} tourActors={tourActors}
                section={activeTab} hideActorPicker={mainMode === 'auto'} onUpdate={onSpellingUpdate}
                onStartSpelling={onStartSpelling} onStopSpelling={onStopSpelling} onSavePlaylist={onSavePlaylist}
                onDeletePlaylist={onDeletePlaylist} onStartAutoTour={onStartAutoTour} onToggleQuiz={onToggleQuiz}
              />
            )}
          {activeTab === 'guess_sound' && onGuessSoundTheme && onGuessSoundLang && onGuessSoundFormat && onToggleGuessSoundAutoLoop && onStartGuessSound && onStopGuessSound && (
            <GuessSoundPanel
              active={guessSoundActive}
              theme={guessSoundTheme}
              lang={guessSoundLang}
              format={guessSoundFormat}
              autoLoop={guessSoundAutoLoop}
              onChangeTheme={onGuessSoundTheme}
              onChangeLang={onGuessSoundLang}
              onChangeFormat={onGuessSoundFormat}
              onToggleAutoLoop={onToggleGuessSoundAutoLoop}
              onStart={onStartGuessSound}
              onStop={onStopGuessSound}
            />
          )}
          {activeTab === 'shadow_quiz' && onShadowQuizTheme && onShadowQuizLang && onShadowQuizFormat && onToggleShadowQuizAutoLoop && onStartShadowQuiz && onStopShadowQuiz && (
            <ShadowQuizPanel
              active={shadowQuizActive} theme={shadowQuizTheme} lang={shadowQuizLang}
              format={shadowQuizFormat} autoLoop={shadowQuizAutoLoop}
              onChangeTheme={onShadowQuizTheme} onChangeLang={onShadowQuizLang}
              onChangeFormat={onShadowQuizFormat} onToggleAutoLoop={onToggleShadowQuizAutoLoop}
              onStart={onStartShadowQuiz} onStop={onStopShadowQuiz}
            />
          )}
          {activeTab === 'colors' && onColorModeLang && onColorModeFormat && onColorModeVehicle && onToggleColorModeAutoLoop && onStartColorMode && onStopColorMode && (
            <ColorModePanel
              active={colorModeActive}
              lang={colorModeLang}
              format={colorModeFormat}
              vehicleChoice={colorModeVehicle}
              autoLoop={colorModeAutoLoop}
              onChangeLang={onColorModeLang}
              onChangeFormat={onColorModeFormat}
              onChangeVehicle={onColorModeVehicle}
              onToggleAutoLoop={onToggleColorModeAutoLoop}
              onStart={onStartColorMode}
              onStop={onStopColorMode}
            />
          )}
          {activeTab === 'garage_match' && onGarageMatchTheme && onGarageMatchLang && onGarageMatchFormat && onToggleGarageMatchAutoLoop && onStartGarageMatch && onStopGarageMatch && (
            <GarageMatchPanel
              active={garageMatchActive}
              theme={garageMatchTheme}
              lang={garageMatchLang}
              format={garageMatchFormat}
              autoLoop={garageMatchAutoLoop}
              onChangeTheme={onGarageMatchTheme}
              onChangeLang={onGarageMatchLang}
              onChangeFormat={onGarageMatchFormat}
              onToggleAutoLoop={onToggleGarageMatchAutoLoop}
              onStart={onStartGarageMatch}
              onStop={onStopGarageMatch}
            />
          )}
          {activeTab === 'convoy_order' && onConvoyOrderSequenceMode && onConvoyOrderCustomText && onConvoyOrderLang && onConvoyOrderFormat && onToggleConvoyOrderAutoLoop && onStartConvoyOrder && onStopConvoyOrder && (
            <ConvoyOrderPanel
              active={convoyOrderActive}
              sequenceMode={convoyOrderSequenceMode}
              customText={convoyOrderCustomText}
              lang={convoyOrderLang}
              format={convoyOrderFormat}
              autoLoop={convoyOrderAutoLoop}
              onChangeSequenceMode={onConvoyOrderSequenceMode}
              onChangeCustomText={onConvoyOrderCustomText}
              onChangeLang={onConvoyOrderLang}
              onChangeFormat={onConvoyOrderFormat}
              onToggleAutoLoop={onToggleConvoyOrderAutoLoop}
              onStart={onStartConvoyOrder}
              onStop={onStopConvoyOrder}
            />
          )}
          {activeTab === 'track' && (
            <TrackRunSection run={run} waypointCount={waypointCount} lockDrawingTrack={true} onUpdate={onUpdate} onStartTrackRun={onStartTrackRun} onUndoPoint={onUndoPoint} onClearTrack={onClearTrack} onResetRunVehicles={onResetRunVehicles} />
          )}
        </div>
      )}
    </section>
  );
}
