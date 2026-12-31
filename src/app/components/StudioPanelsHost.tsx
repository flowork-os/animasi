import { HeaderBar } from '../../components/HeaderBar.tsx';
import { TopRightControls } from '../../components/TopRightControls.tsx';
import { RunPanel } from '../../components/RunPanel.tsx';
import { InspectorPanel } from '../../components/InspectorPanel.tsx';
import { DriveHUD } from '../../components/DriveHUD.tsx';
import { sampleTerrainHeight } from '../../sim/physics.ts';
import { filterKidsSafeWords } from '../../sim/edu.ts';
import { countTotalAdInstances } from '../../sim/adBillboards.ts';
import { createSceneObjectFromCatalog } from '../../sim/catalog.ts';
import { applyVehicleRole } from '../../sim/traffic.ts';
import { formatActorDisplayName, isPrimaryRoleEligible } from '../../sim/actorModes.ts';
import { clampRecordDurationSec } from '../../sim/battle.ts';
import { findClearSpawnPos, pickRandomEligibleActor } from '../defaults.ts';
import { scheduleFocusObject } from '../hooks/focusActorHelper.ts';
import type { StudioPanelsHostProps } from './StudioPanelsTypes.ts';

export function StudioPanelsHost(p: StudioPanelsHostProps) {
  const sec = p.objects.find((o) => o.isSecondaryVehicle);
  return (
    <>
      {!p.hideAllUiForLive && !p.isRecordingVideo && p.visibility.header && (
        <HeaderBar
          mode={p.mode} mapName={p.mapName} visualOpen={p.visualOpen} onToggleVisual={() => p.setVisualOpen((v) => !v)}
          onOpenLive={() => p.setLiveModalOpen(true)} onOpenPro={() => p.setProOpen(true)} onOpenVClip={p.onOpenVClip} onOpenReklame={() => p.setAdBillboardsOpen(true)}
          reklameCount={p.adBillboardsConfig.enabled ? countTotalAdInstances(p.adBillboardsConfig) : 0} onOpenInfo={() => p.setInfoOpen(true)}
          onQuickSave={p.handleQuickSave} onOpenSaveMap={() => p.setSaveMapOpen(true)} onResetMap={p.handleResetMap} onResetLayout={p.handleResetLayout}
          onToggleMode={() => { p.audioEngine.unlock(); if (p.mode === 'play') { if (p.battleSettings.active) p.handleStopBattle(); p.deactivateAllModesExcept('editor'); p.setMode('editor'); } else { p.deactivateAllModesExcept('play_free'); p.setMode('play'); } }}
        />
      )}

      {!p.liveSettings.active && !p.isRecordingVideo && (
        <TopRightControls
          quality={p.quality} muted={p.audioSettings.muted} uiHidden={p.uiHidden} isRecordingVideo={p.isRecordingVideo}
          recordAspect={p.recordAspect} recordResolution={p.recordResolution} clipCount={p.videoClipCount} visibility={p.visibility}
          audioOpen={p.audioOpen} ecoMode={p.ecoMode}
          onToggleEco={() => p.setEcoMode((prev) => { const next = !prev; p.showToast(next ? 'Mode Hemat GPU aktif (bayangan & partikel diringankan).' : 'Mode Grafis Normal aktif.'); return next; })}
          onCycleQuality={() => p.setQuality((q) => (q === 'low' ? 'medium' : q === 'medium' ? 'high' : 'low'))}
          onToggleMute={() => p.setAudioSettings((a) => ({ ...a, muted: !a.muted }))} onToggleAudioPanel={() => p.setAudioOpen((v) => !v)}
          onToggleHideUi={() => p.setUiHidden((v) => !v)} onToggleVisibility={(key) => p.setVisibility((v) => ({ ...v, [key]: !v[key] }))}
          onToggleRecordVideo={p.handleToggleRecordVideo}
          onChangeAspect={(next) => {
            p.setRecordAspect(next);
            p.setBattleSettings((b) => {
              const rawCur = Number(b.recordDurationSec);
              const nextDur = next === '16:9' ? (Number.isFinite(rawCur) && rawCur >= 60 ? clampRecordDurationSec(rawCur, '16:9') : 300) : (Number.isFinite(rawCur) && rawCur <= 180 ? clampRecordDurationSec(rawCur, '9:16') : 59);
              return { ...b, recordAspect: next, recordDurationSec: nextDur };
            });
          }}
          onChangeResolution={p.setRecordResolution} onOpenClips={() => p.setClipsOpen(true)} onOpenThumbnailStudio={p.handleOpenThumbnailStudio} onOpenVideoGen={p.onOpenVideoGen} onLogout={p.onLogout}
        />
      )}

      {!p.hideAllUiForLive && p.visibility.runPanel && p.mode === 'editor' && (
        <RunPanel
          run={p.runSettings} waypointCount={p.trackTargetObj?.waypoints.length ?? 0} targetName={p.trackTargetObj ? formatActorDisplayName(p.trackTargetObj) : null}
          targetAssetId={p.trackTargetObj?.assetId ?? null} targetWeaponOverride={p.trackTargetObj?.weaponOverride ?? null}
          secondaryTargetName={sec ? formatActorDisplayName(sec) : null} pos={p.runPanelPos} onMovePos={p.setRunPanelPos}
          onUpdate={(patch) => p.setRunSettings((r) => ({ ...r, ...patch, ...(p.studioSubMode === 'track' && p.mode === 'editor' ? { drawingTrack: true, loop: patch.loop ?? true } : patch.drawingTrack === true ? { loop: true } : {}) }))}
          autoView={p.autoView} onChangeAutoView={p.handleChangeAutoView}
          onStartTrackRun={() => {
            p.audioEngine.unlock();
            const target = p.trackTargetObj;
            if (!target) {
              p.showToast('Pilih karakter atau kendaraan terlebih dahulu.');
              return;
            }
            if (target.waypoints.length < 2) {
              p.setRunSettings((r) => ({ ...r, active: false, paused: false, drawingTrack: true, loop: true }));
              p.showToast('Klik tanah minimal 2 titik untuk membuat jalur terlebih dahulu!');
              return;
            }
            p.deactivateAllModesExcept('play_auto_run');
            p.setSelectedId(target.id);
            p.setSpelling((s) => ({ ...s, active: false, tourActorId: target.id }));
            p.setRunSettings((r) => ({ ...r, active: true, paused: false, drawingTrack: false, autoTraffic: true }));
            p.setCameraMode(p.autoView === 'top' ? 'top' : p.autoView === 'follow' ? 'follow' : 'cinematic');
            p.setMode('play');
            const focusId = target.id;
            scheduleFocusObject(p.viewportRef, focusId, { switchActive: true, initialDelayMs: 60 });
          }}
          onStartFreePlay={() => { p.audioEngine.unlock(); p.prepareRandomMapAndActor('free'); p.deactivateAllModesExcept('play_free'); p.setCameraMode('follow'); p.setMode('play'); }}
          onChangeTargetWeapon={p.trackTargetObj ? (weaponId) => p.handleChangeWeaponForObject(p.trackTargetObj!.id, weaponId) : undefined}
          onUndoPoint={p.handleUndoTrackPoint} onClearTrack={p.handleClearTrack} onResetRunVehicles={() => p.viewportRef.current?.resetRunVehicles()}
          spelling={p.tourActorSelection === 'random' ? { ...p.spelling, tourActorId: null } : p.spelling} playlists={p.wordPlaylists} quiz={p.quiz} tourActors={p.objects}
          onSpellingUpdate={(patch) => {
            if (!('tourActorId' in patch)) { p.setSpelling((s) => ({ ...s, ...patch })); return; }
            const chosen = patch.tourActorId ? (p.objects.find((o) => o.id === patch.tourActorId) ?? null) : pickRandomEligibleActor(p.objects, 'any');
            p.setTourActorSelection(patch.tourActorId || 'random');
            p.setSpelling((s) => ({ ...s, ...patch, tourActorId: chosen?.id ?? null }));
            if (chosen) {
              p.setObjects((prev) => {
                const unhidden = prev.map((o) => (o.id === chosen.id && !o.visible ? { ...o, visible: true } : o));
                return isPrimaryRoleEligible(chosen) ? applyVehicleRole(unhidden, chosen.id, 'primary') : unhidden;
              });
              p.setSelectedId(chosen.id);
              scheduleFocusObject(p.viewportRef, chosen.id, { switchActive: true });
              p.showToast(`${patch.tourActorId ? 'Utama' : 'Utama Acak'}: ${formatActorDisplayName(chosen)}`);
            } else {
              p.showToast('Utama: Acak (Random)');
            }
          }}
          onSpawnTourActor={(assetId) => {
            const pos = findClearSpawnPos(p.objects, { x: 1.8, z: 2.2 });
            const created = createSceneObjectFromCatalog(assetId, { x: pos.x, y: sampleTerrainHeight(p.terrain, pos.x, pos.z), z: pos.z });
            if (!created) return;
            const spawned = { ...created, visible: true };
            p.setObjects((prev) => (isPrimaryRoleEligible(spawned) ? applyVehicleRole([...prev, spawned], spawned.id, 'primary') : [...prev, spawned]));
            p.setTourActorSelection(spawned.id);
            p.setSpelling((s) => ({ ...s, tourActorId: spawned.id }));
            p.setSelectedId(spawned.id);
            scheduleFocusObject(p.viewportRef, spawned.id, { switchActive: true });
            p.showToast(`${formatActorDisplayName(spawned)} ditambahkan & dipilih sebagai Utama!`);
          }}
          onStartSpelling={() => {
            p.audioEngine.unlock();
            const safe = filterKidsSafeWords(p.spelling.rawInput);
            if (safe.blocked.length > 0) p.showToast(`Filter Anak melewati kata tidak aman: ${safe.blocked.join(', ')}`);
            if (safe.words.length === 0) { p.showToast('Masukkan minimal 1 kata aman untuk dieja.'); return; }
            const { pickedActor } = p.prepareRandomMapAndActor('spell'); p.deactivateAllModesExcept('edu_spelling');
            p.setCameraMode(p.autoView === 'top' ? 'top' : p.autoView === 'follow' ? 'follow' : 'cinematic');
            p.setSpelling((s) => ({ ...s, rawInput: safe.safeRaw, active: true, wordIndex: 0, ...(pickedActor ? { tourActorId: pickedActor.id } : {}) })); p.setMode('play');
          }}
          onStopSpelling={() => { p.setSpelling((s) => ({ ...s, active: false })); p.setSpellingHud(null); }}
          onSavePlaylist={p.handleSavePlaylist} onDeletePlaylist={p.handleDeletePlaylist} onStartAutoTour={p.handleStartAutoTour} onToggleQuiz={p.handleToggleQuiz}
          battle={p.battleSettings} isMainRoblox={p.isMainRoblox} canBattleHero={p.canBattleHero} rivalCountInScene={p.rivalRobloxCount} monsterCountInScene={p.monsterCountInScene} gankCountInScene={p.gankCountInScene}
          onBattleUpdate={(patch) => p.setBattleSettings((b) => ({ ...b, ...patch }))} onStartBattle={p.handleStartBattle} onStopBattle={p.handleStopBattle}
          onUseRobloxHero={p.handleUseRobloxHero} onUseNinjaHero={p.handleUseNinjaHero} onSpawnRival={p.handleSpawnRivalRoblox} onSpawnMonster={p.handleSpawnMonster} onSpawnGank={p.handleSpawnGankMotor}
          onShuffleZone={p.handleShuffleBattleZone} onOneClickShort={p.handleOneClickShort} onStartBatchBattleShorts={p.handleStartBatchBattleShorts} onStopBatchBattleShorts={p.handleStopBatchBattleShorts}
          battleBatchStatus={p.battleBatchStatus} recordResolution={p.recordResolution} onChangeRecordResolution={p.setRecordResolution}
          recordAspect={p.battleSettings.recordAspect === '16:9' ? '16:9' : '9:16'} onChangeRecordAspect={p.setRecordAspect} onOpenAudioPanel={() => p.setAudioOpen((v) => !v)}
          onStartObstacleChallenge={p.handleStartObstacleChallenge} onStartPoliceChase={p.handleStartPoliceChase} onStartEliminationRace={p.handleStartEliminationRace}
          onStartConvoyEscape={p.handleStartConvoyEscape} onStartMeleeDuel={p.handleStartMeleeDuel} onOpenHighlightReel={() => p.setHighlightReelOpen(true)}
          onModeChange={(main, sub) => {
            p.setStudioModeState({ main, sub });
            if (sub === 'track') {
              p.setMode('editor');
              p.setRunSettings((r) => ({ ...r, active: false, paused: false, drawingTrack: true, loop: true }));
            } else if (p.mode === 'editor') {
              p.setRunSettings((r) => (r.drawingTrack ? { ...r, drawingTrack: false } : r));
            }
          }} currentMapPresetId={p.terrain.presetId} mapSelection={p.mapSelection} onSelectMap={p.handleSelectMap} onLoadPreset={p.handleLoadPreset}
          battleHeroId={p.mainRobloxObj?.id ?? null} battleHeroSelection={p.battleHeroSelection} onSelectBattleHero={p.handleSelectBattleHero} onSpawnBattleHero={p.handleSpawnBattleHero} onResetBattleHeroRandom={p.handleResetBattleHeroRandom}
          guessSoundActive={p.guessSoundActive}
          guessSoundTheme={p.guessSoundTheme}
          guessSoundLang={p.guessSoundLang}
          guessSoundFormat={p.guessSoundFormat}
          guessSoundAutoLoop={p.guessSoundAutoLoop}
          onGuessSoundTheme={p.onGuessSoundTheme}
          onGuessSoundLang={p.onGuessSoundLang}
          onGuessSoundFormat={p.onGuessSoundFormat}
          onToggleGuessSoundAutoLoop={p.onToggleGuessSoundAutoLoop}
          onStartGuessSound={p.onStartGuessSound}
          onStopGuessSound={p.onStopGuessSound}
          colorModeActive={p.colorModeActive}
          colorModeLang={p.colorModeLang}
          colorModeFormat={p.colorModeFormat}
          colorModeVehicle={p.colorModeVehicle}
          colorModeAutoLoop={p.colorModeAutoLoop}
          onColorModeLang={p.onColorModeLang}
          onColorModeFormat={p.onColorModeFormat}
          onColorModeVehicle={p.onColorModeVehicle}
          onToggleColorModeAutoLoop={p.onToggleColorModeAutoLoop}
          onStartColorMode={p.onStartColorMode}
          onStopColorMode={p.onStopColorMode}
          garageMatchActive={p.garageMatchActive}
          garageMatchTheme={p.garageMatchTheme}
          garageMatchLang={p.garageMatchLang}
          garageMatchFormat={p.garageMatchFormat}
          garageMatchAutoLoop={p.garageMatchAutoLoop}
          onGarageMatchTheme={p.onGarageMatchTheme}
          onGarageMatchLang={p.onGarageMatchLang}
          onGarageMatchFormat={p.onGarageMatchFormat}
          onToggleGarageMatchAutoLoop={p.onToggleGarageMatchAutoLoop}
          onStartGarageMatch={p.onStartGarageMatch}
          onStopGarageMatch={p.onStopGarageMatch}
          convoyOrderActive={p.convoyOrderActive}
          convoyOrderSequenceMode={p.convoyOrderSequenceMode}
          convoyOrderCustomText={p.convoyOrderCustomText}
          convoyOrderLang={p.convoyOrderLang}
          convoyOrderFormat={p.convoyOrderFormat}
          convoyOrderAutoLoop={p.convoyOrderAutoLoop}
          onConvoyOrderSequenceMode={p.onConvoyOrderSequenceMode}
          onConvoyOrderCustomText={p.onConvoyOrderCustomText}
          onConvoyOrderLang={p.onConvoyOrderLang}
          onConvoyOrderFormat={p.onConvoyOrderFormat}
          onToggleConvoyOrderAutoLoop={p.onToggleConvoyOrderAutoLoop}
          onStartConvoyOrder={p.onStartConvoyOrder}
          onStopConvoyOrder={p.onStopConvoyOrder}
          shadowQuizActive={p.shadowQuizActive}
          shadowQuizTheme={p.shadowQuizTheme}
          shadowQuizLang={p.shadowQuizLang}
          shadowQuizFormat={p.shadowQuizFormat}
          shadowQuizAutoLoop={p.shadowQuizAutoLoop}
          onShadowQuizTheme={p.onShadowQuizTheme}
          onShadowQuizLang={p.onShadowQuizLang}
          onShadowQuizFormat={p.onShadowQuizFormat}
          onToggleShadowQuizAutoLoop={p.onToggleShadowQuizAutoLoop}
          onStartShadowQuiz={p.onStartShadowQuiz}
          onStopShadowQuiz={p.onStopShadowQuiz}
          crashRaceActive={p.crashRaceActive}
          crashRaceHeroAssetId={p.crashRaceHeroAssetId}
          crashRaceMapId={p.crashRaceMapId}
          crashRaceAspect={p.crashRaceAspect}
          crashRaceLang={p.crashRaceLang}
          crashRaceVariant={p.crashRaceVariant}
          crashRaceEduCategory={p.crashRaceEduCategory}
          crashRaceAutoLoop={p.crashRaceAutoLoop}
          onCrashRaceHero={p.onCrashRaceHero}
          onCrashRaceMap={p.onCrashRaceMap}
          onCrashRaceAspect={p.onCrashRaceAspect}
          onCrashRaceLang={p.onCrashRaceLang}
          onCrashRaceVariant={p.onCrashRaceVariant}
          onCrashRaceEduCategory={p.onCrashRaceEduCategory}
          onToggleCrashRaceAutoLoop={p.onToggleCrashRaceAutoLoop}
          onStartCrashRace={p.onStartCrashRace}
          onStopCrashRace={p.onStopCrashRace}
          escapeRunActive={p.escapeRunActive}
          escapeRunHeroAssetId={p.escapeRunHeroAssetId}
          escapeRunMapId={p.escapeRunMapId}
          escapeRunChaserKind={p.escapeRunChaserKind}
          escapeRunAspect={p.escapeRunAspect}
          escapeRunLang={p.escapeRunLang}
          escapeRunAutoLoop={p.escapeRunAutoLoop}
          onEscapeRunHero={p.onEscapeRunHero}
          onEscapeRunMap={p.onEscapeRunMap}
          onEscapeRunChaser={p.onEscapeRunChaser}
          onEscapeRunAspect={p.onEscapeRunAspect}
          onEscapeRunLang={p.onEscapeRunLang}
          onToggleEscapeRunAutoLoop={p.onToggleEscapeRunAutoLoop}
          onStartEscapeRun={p.onStartEscapeRun}
          onStopEscapeRun={p.onStopEscapeRun}
          tugOfWarActive={p.tugOfWarActive}
          tugOfWarHeroAssetId={p.tugOfWarHeroAssetId}
          tugOfWarRivalAssetId={p.tugOfWarRivalAssetId}
          tugOfWarMapId={p.tugOfWarMapId}
          tugOfWarFormat={p.tugOfWarFormat}
          tugOfWarClashStyle={p.tugOfWarClashStyle}
          tugOfWarAspect={p.tugOfWarAspect}
          tugOfWarLang={p.tugOfWarLang}
          tugOfWarAutoLoop={p.tugOfWarAutoLoop}
          onTugOfWarHero={p.onTugOfWarHero}
          onTugOfWarRival={p.onTugOfWarRival}
          onTugOfWarMap={p.onTugOfWarMap}
          onTugOfWarFormat={p.onTugOfWarFormat}
          onTugOfWarClashStyle={p.onTugOfWarClashStyle}
          onTugOfWarAspect={p.onTugOfWarAspect}
          onTugOfWarLang={p.onTugOfWarLang}
          onToggleTugOfWarAutoLoop={p.onToggleTugOfWarAutoLoop}
          onStartTugOfWar={p.onStartTugOfWar}
          onStopTugOfWar={p.onStopTugOfWar}
          dominoChainActive={p.dominoChainActive}
          dominoChainHeroAssetId={p.dominoChainHeroAssetId}
          dominoChainPattern={p.dominoChainPattern}
          dominoChainCount={p.dominoChainCount}
          dominoChainMapId={p.dominoChainMapId}
          dominoChainAspect={p.dominoChainAspect}
          dominoChainLang={p.dominoChainLang}
          dominoChainAutoLoop={p.dominoChainAutoLoop}
          onDominoChainHero={p.onDominoChainHero}
          onDominoChainPattern={p.onDominoChainPattern}
          onDominoChainCount={p.onDominoChainCount}
          onDominoChainMap={p.onDominoChainMap}
          onDominoChainAspect={p.onDominoChainAspect}
          onDominoChainLang={p.onDominoChainLang}
          onToggleDominoChainAutoLoop={p.onToggleDominoChainAutoLoop}
          onStartDominoChain={p.onStartDominoChain}
          onStopDominoChain={p.onStopDominoChain}
          squeezeGateActive={p.squeezeGateActive}
          squeezeGateStyle={p.squeezeGateStyle}
          squeezeGateVehicleCount={p.squeezeGateVehicleCount}
          squeezeGateMapId={p.squeezeGateMapId}
          squeezeGateAspect={p.squeezeGateAspect}
          squeezeGateLang={p.squeezeGateLang}
          squeezeGateAutoLoop={p.squeezeGateAutoLoop}
          onSqueezeGateStyle={p.onSqueezeGateStyle}
          onSqueezeGateVehicleCount={p.onSqueezeGateVehicleCount}
          onSqueezeGateMap={p.onSqueezeGateMap}
          onSqueezeGateAspect={p.onSqueezeGateAspect}
          onSqueezeGateLang={p.onSqueezeGateLang}
          onToggleSqueezeGateAutoLoop={p.onToggleSqueezeGateAutoLoop}
          onStartSqueezeGate={p.onStartSqueezeGate}
          onStopSqueezeGate={p.onStopSqueezeGate}
          fragileBridgeActive={p.fragileBridgeActive}
          fragileBridgeSurface={p.fragileBridgeSurface}
          fragileBridgeMapId={p.fragileBridgeMapId}
          fragileBridgeAspect={p.fragileBridgeAspect}
          fragileBridgeLang={p.fragileBridgeLang}
          fragileBridgeAutoLoop={p.fragileBridgeAutoLoop}
          onFragileBridgeSurface={p.onFragileBridgeSurface}
          onFragileBridgeMap={p.onFragileBridgeMap}
          onFragileBridgeAspect={p.onFragileBridgeAspect}
          onFragileBridgeLang={p.onFragileBridgeLang}
          onToggleFragileBridgeAutoLoop={p.onToggleFragileBridgeAutoLoop}
          onStartFragileBridge={p.onStartFragileBridge}
          onStopFragileBridge={p.onStopFragileBridge}
          rescueTeamActive={p.rescueTeamActive}
          rescueTeamMapId={p.rescueTeamMapId}
          rescueTeamAspect={p.rescueTeamAspect}
          rescueTeamLang={p.rescueTeamLang}
          rescueTeamAutoLoop={p.rescueTeamAutoLoop}
          onRescueTeamMap={p.onRescueTeamMap}
          onRescueTeamAspect={p.onRescueTeamAspect}
          onRescueTeamLang={p.onRescueTeamLang}
          onToggleRescueTeamAutoLoop={p.onToggleRescueTeamAutoLoop}
          onStartRescueTeam={p.onStartRescueTeam}
          onStopRescueTeam={p.onStopRescueTeam}
        />
      )}

      {!p.hideAllUiForLive && p.visibility.inspector && p.mode === 'editor' && p.selectedObj && (
        <InspectorPanel
          obj={p.selectedObj} libraryObjects={p.libraryObjects} onClose={() => p.setSelectedId(null)} onChange={(patch) => p.handleUpdateObject(p.selectedObj!.id, patch)}
          onHotSwapBuiltin={(item) => p.handleHotSwapBuiltin(p.selectedObj!.id, item)} onHotSwapCustom={(item) => p.handleHotSwapCustom(p.selectedObj!.id, item)}
          onSnapToGround={() => p.handleUpdateObject(p.selectedObj!.id, { position: { ...p.selectedObj!.position, y: sampleTerrainHeight(p.terrain, p.selectedObj!.position.x, p.selectedObj!.position.z) } })}
          onFlip180={() => p.handleUpdateObject(p.selectedObj!.id, { rotationY: p.selectedObj!.rotationY + Math.PI })}
          onDuplicate={() => p.handleDuplicateObj(p.selectedObj!.id)} onArrayDuplicate={() => p.handleArrayDuplicate(p.selectedObj!.id)}
          onFocus={() => p.viewportRef.current?.focusObject(p.selectedObj!.id)} onSetMainVehicle={() => p.handleSetVehicleRole(p.selectedObj!.id, 'primary')}
          onSetSecondaryVehicle={() => p.handleSetVehicleRole(p.selectedObj!.id, 'secondary')} onStartDrawTrack={() => p.setRunSettings((r) => ({ ...r, drawingTrack: true, loop: true }))}
          onClearTrack={p.handleClearTrack} onDelete={() => p.handleDeleteObj(p.selectedObj!.id)}
        />
      )}

      {!p.hideAllUiForLive && !p.isRecordingVideo && !p.battleSettings.active && !p.guessSoundActive && !p.shadowQuizActive && !p.colorModeActive && !p.garageMatchActive && !p.convoyOrderActive && !p.crashRaceActive && !p.escapeRunActive && !p.tugOfWarActive && !p.dominoChainActive && !p.squeezeGateActive && !p.fragileBridgeActive && !p.rescueTeamActive && p.visibility.hud && p.mode === 'play' && (
        <DriveHUD
          telemetry={p.telemetry} objects={p.objects} terrainSize={p.terrain.size} cameraMode={p.cameraMode} lightMode={p.lightMode} turnSignal={p.turnSignal}
          isRecordingLayer={p.isRecordingLayer} recordedLayers={p.recordedLayers} recordAspect={p.recordAspect} isRecordingVideo={p.isRecordingVideo} showControls={p.visibility.controls}
          onCameraMode={p.setCameraMode} onCycleLight={p.handleCycleLight} onTurnSignal={p.setTurnSignal}
          onHornDown={() => { p.setHornPressed(true); p.audioEngine.setHorn(true); }} onHornUp={() => { p.setHornPressed(false); p.audioEngine.setHorn(false); }}
          onEnterExit={() => p.viewportRef.current?.enterOrExitVehicle()} onToggleHitch={() => p.viewportRef.current?.toggleTrailerHitch()} onToggleHover={() => p.setHoverActive((h) => !h)}
          onResetDestructibles={() => p.viewportRef.current?.resetDestructibles()} onRepairVehicle={() => p.viewportRef.current?.repairActiveVehicle()} onFireWeapon={() => p.viewportRef.current?.fireActiveWeapon()}
          onChangeWeapon={(weaponId) => { const target = p.objects.find((o) => o.name === p.telemetry.activeObjectName) ?? p.objects.find((o) => o.isMainVehicle); if (target) p.handleChangeWeaponForObject(target.id, weaponId); }}
          battleActive={p.battleSettings.active} onToggleBattle={() => { if (p.battleSettings.active) p.handleStopBattle(); else p.handleStartBattle(); }}
          onToggleRecordLayer={p.handleToggleRecordLayer} onDeleteLayer={(id) => p.setRecordedLayers((prev) => prev.filter((l) => l.id !== id))}
          onSwitchVehicle={(id) => p.viewportRef.current?.switchActiveVehicle(id)} autoTraffic={p.runSettings.autoTraffic ?? true}
          onToggleAutoTraffic={(enabled) => p.setRunSettings((r) => ({ ...r, autoTraffic: enabled }))} crashSlowMo={p.runSettings.crashSlowMo ?? true}
          onToggleSlowMo={(enabled) => p.setRunSettings((r) => ({ ...r, crashSlowMo: enabled }))} stormActive={p.themeEffect === 'storm'}
          onToggleStorm={() => p.setThemeEffect((prev) => (prev === 'storm' ? 'none' : 'storm'))} onTouchInput={(patch) => p.setTouchInput((t) => ({ ...t, ...patch }))}
        />
      )}
    </>
  );
}
