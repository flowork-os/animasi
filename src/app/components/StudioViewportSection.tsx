import { SimulatorViewport } from '../../engine/SimulatorViewport.tsx';
import { QuizHUD, WordBuilderHUD } from '../../components/SpellingPanel.tsx';
import { ColorModeHUD } from '../../components/ColorModeHUD.tsx';
import { GarageMatchHUD } from '../../components/GarageMatchHUD.tsx';
import { ConvoyOrderHUD } from '../../components/ConvoyOrderHUD.tsx';
import { TourMomentHUD } from '../../components/TourMomentHUD.tsx';
import { GuessSoundHUD } from '../../components/GuessSoundHUD.tsx';
import { ShadowQuizHUD } from '../../components/ShadowQuizHUD.tsx';
import { CrashRaceHUD } from '../../components/CrashRaceHUD.tsx';
import { EscapeRunHUD } from '../../components/EscapeRunHUD.tsx';
import { TugOfWarHUD } from '../../components/TugOfWarHUD.tsx';
import { DominoChainHUD } from '../../components/DominoChainHUD.tsx';
import { SqueezeGateHUD } from '../../components/SqueezeGateHUD.tsx';
import { FragileBridgeHUD } from '../../components/FragileBridgeHUD.tsx';
import { RescueTeamHUD } from '../../components/RescueTeamHUD.tsx';
import { BattleViewportOverlays } from './BattleViewportOverlays.tsx';
import { GARAGE_COLOR_PALETTE } from '../../sim/studioPro.ts';
import type { StudioViewportSectionProps } from './StudioViewportTypes.ts';

export function StudioViewportSection(p: StudioViewportSectionProps) {
  const adSurfaceMode =
    p.battleSettings.active || p.studioSubMode === 'battle'
      ? 'battle'
      : p.studioSubMode === 'track'
        ? 'track'
        : p.studioMainMode === 'manual' ||
            p.studioSubMode === 'play' ||
            (p.liveSettings.active &&
              p.studioSubMode !== 'spell' &&
              p.studioSubMode !== 'az' &&
              p.studioSubMode !== 'shapes' &&
              p.studioSubMode !== 'quiz' &&
              p.studioSubMode !== 'guess_sound' &&
              p.studioSubMode !== 'shadow_quiz' &&
              p.studioSubMode !== 'colors' &&
              p.studioSubMode !== 'garage_match' &&
              p.studioSubMode !== 'convoy_order' &&
              p.studioSubMode !== 'crash_race')
          ? 'free'
          : undefined;
  const guessSoundActive = Boolean(p.guessSoundPlan && p.mode === 'play');
  const shadowQuizActive = Boolean(p.shadowQuizPlan && p.mode === 'play');
  const colorModeActive = Boolean(p.colorModePlan && p.mode === 'play');
  const garageMatchActive = Boolean(p.garageMatchPlan && p.mode === 'play');
  const convoyOrderActive = Boolean(p.convoyOrderPlan && p.mode === 'play');
  const crashRaceActive = Boolean(p.crashRacePlan && p.mode === 'play');
  const escapeRunActive = Boolean(p.escapeRunPlan && p.mode === 'play');
  const tugOfWarActive = Boolean(p.tugOfWarPlan && p.mode === 'play');
  const dominoChainActive = Boolean(p.dominoChainPlan && p.mode === 'play');
  const squeezeGateActive = Boolean(p.squeezeGatePlan && p.mode === 'play');
  const fragileBridgeActive = Boolean(p.fragileBridgePlan && p.mode === 'play');
  const rescueTeamActive = Boolean(p.rescueTeamPlan && p.mode === 'play');

  return (
    <>
      <SimulatorViewport
        ref={p.viewportRef}
        mode={p.mode}
        quality={p.quality}
        terrain={p.terrain}
        objects={p.displayObjects}
        selectedId={p.selectedId}
        visual={p.visual}
        audioSettings={p.audioSettings}
        brush={p.brush}
        runSettings={p.runSettings}
        cameraMode={p.cameraMode}
        lightMode={p.lightMode}
        turnSignal={p.turnSignal}
        hoverActive={p.hoverActive}
        hornPressed={p.hornPressed}
        touchInput={p.touchInput}
        recordedLayers={p.recordedLayers}
        audioEngine={p.audioEngine}
        liveSettings={p.liveSettings}
        libraryVersion={p.libraryVersion}
        onSelectObject={p.setSelectedId}
        onObjectTransform={p.handleObjectTransform}
        onAddWaypoint={p.handleAddWaypoint}
        onTerrainChange={p.handleTerrainChange}
        onTelemetry={p.setTelemetry}
        onFocusedObjectChange={p.setLiveFocusedObj}
        onVideoSaved={p.handleVideoSaved}
        onToast={p.showToast}
        onLightCycle={p.handleCycleLight}
        onHoverToggle={() => p.setHoverActive((h) => !h)}
        onLetterHit={p.handleLetterHit}
        onShapeHit={p.handleShapeHit}
        onNumberHit={p.handleNumberHit}
        onAnimalHit={p.handleAnimalHit}
        onColorWash={p.handleColorWash}
        quizTargetId={p.quiz.active ? p.quiz.targetObjectId : null}
        onQuizHit={p.handleQuizHit}
        ecoMode={p.ecoMode}
        spelling={p.spelling}
        onSpellingHud={p.setSpellingHud}
        onSpellingWordIndex={(nextIdx) => p.setSpelling((s) => ({ ...s, wordIndex: nextIdx }))}
        globalLang={p.globalLang}
        phonicsMode={p.phonicsMode}
        cartoonEyes={p.cartoonEyes}
        countingDropActive={p.countingDropActive}
        rescueModeActive={p.rescueModeActive}
        themeEffect={p.themeEffect}
        birthdaySettings={p.birthdaySettings}
        brandingSettings={p.brandingSettings}
        adBillboardsConfig={p.adBillboardsConfig}
        adBillboardsResetNonce={p.adBillboardsResetNonce}
        activeStudioSubMode={p.studioMainMode === 'auto' ? p.studioSubMode : 'manual'}
        adSurfaceMode={adSurfaceMode}
        onAdValidationReport={p.setAdValidationReport}
        onGarageSort={(colorKey, matched, phrase) =>
          p.showEduPopup(matched ? 'GARAGE MATCH!' : 'GARAGE', matched ? '★' : '●', phrase.toUpperCase(), GARAGE_COLOR_PALETTE.find((c) => c.key === colorKey)?.hex ?? '#22c55e')
        }
        onCountingTick={(count, word) => p.showEduPopup('COUNT', String(count), word.toUpperCase(), count % 2 === 0 ? '#3b82f6' : '#f59e0b')}
        onPlaygroundEvent={(kind, label, color) => p.showEduPopup(kind, kind === 'BOING' ? '★' : kind === 'FOAM WASH' ? '●' : '!', label, color)}
        onRescueActChange={(_actIdx, subtitle) => p.setRescueSubtitle(subtitle)}
        onBirthdayFinale={p.handleBirthdayFinale}
        onDriverCta={p.handleDriverCta}
        recordAspect={p.recordAspect}
        spellingHud={p.spellingHud}
        birthdayFinale={p.birthdayFinale}
        driverCtaMsg={p.driverCtaMsg}
        rescueSubtitle={p.rescueSubtitle}
        eduPopup={p.eduPopup && !p.spelling.active && !guessSoundActive && !shadowQuizActive && !colorModeActive && !garageMatchActive && !crashRaceActive && !escapeRunActive && !tugOfWarActive && !dominoChainActive && !squeezeGateActive && !fragileBridgeActive && !rescueTeamActive ? { tag: p.eduPopup.tag, big: p.eduPopup.big, label: p.eduPopup.label, color: p.eduPopup.color } : null}
        quizBanner={p.quiz.active && !p.spelling.active && !guessSoundActive && !shadowQuizActive && !colorModeActive && !garageMatchActive && !crashRaceActive && !escapeRunActive && !tugOfWarActive && !dominoChainActive && !squeezeGateActive && !fragileBridgeActive && !rescueTeamActive && p.quiz.targetObjectId ? { prompt: p.spelling.voiceLang === 'id' ? p.quiz.promptId : p.quiz.promptEn, targetLabel: p.quiz.targetLabel, targetColor: p.quiz.targetColor, score: p.quiz.score } : null}
        battleSettings={p.battleSettings}
        onBattleHud={p.setBattleHud}
        onHeroHitMarker={p.triggerHeroHitMarker}
        onWaveCleared={p.handleWaveCleared}
        onAirDropPickup={p.handleAirDropPickup}
        onBossSummonMinions={p.handleBossSummonMinions}
        onHighlightEvent={p.handleHighlightEvent}
        guessSoundPlan={p.guessSoundPlan}
        guessSoundFormat={p.guessSoundFormat}
        guessSoundRunSeq={p.guessSoundRunSeq}
        guessSoundHud={p.guessSoundHud}
        onGuessSoundHud={p.setGuessSoundHud}
        onGuessSoundLoopNext={p.handleGuessSoundLoopNext}
        colorModePlan={p.colorModePlan}
        colorModeRunSeq={p.colorModeRunSeq}
        onColorModeHud={p.setColorModeHud}
        onColorModeLoopNext={p.handleColorModeLoopNext}
        garageMatchPlan={p.garageMatchPlan}
        garageMatchRunSeq={p.garageMatchRunSeq}
        garageMatchHud={p.garageMatchHud}
        onGarageMatchHud={p.setGarageMatchHud}
        onGarageMatchLoopNext={p.handleGarageMatchLoopNext}
        convoyOrderPlan={p.convoyOrderPlan}
        convoyOrderRunSeq={p.convoyOrderRunSeq}
        convoyOrderHud={p.convoyOrderHud}
        onConvoyOrderHud={p.setConvoyOrderHud}
        onConvoyOrderLoopNext={p.handleConvoyOrderLoopNext}
        tourMomentsPlan={p.tourMomentsPlan}
        tourMomentHud={p.tourMomentHud}
        onTourMomentHud={p.setTourMomentHud}
        shadowQuizPlan={p.shadowQuizPlan}
        shadowQuizRunSeq={p.shadowQuizRunSeq}
        shadowQuizHud={p.shadowQuizHud}
        onShadowQuizHud={p.setShadowQuizHud}
        onShadowQuizLoopNext={p.handleShadowQuizLoopNext}
        crashRacePlan={p.crashRacePlan}
        crashRaceRunSeq={p.crashRaceRunSeq}
        crashRacePaused={p.crashRacePaused}
        crashRaceMuted={p.crashRaceMuted}
        onCrashRaceHud={p.setCrashRaceHud}
        onCrashRaceLoopNext={p.handleCrashRaceLoopNext}
        escapeRunPlan={p.escapeRunPlan}
        escapeRunRunSeq={p.escapeRunRunSeq}
        escapeRunPaused={p.escapeRunPaused}
        escapeRunMuted={p.escapeRunMuted}
        onEscapeRunHud={p.setEscapeRunHud}
        onEscapeRunLoopNext={p.handleEscapeRunLoopNext}
        tugOfWarPlan={p.tugOfWarPlan}
        tugOfWarRunSeq={p.tugOfWarRunSeq}
        tugOfWarPaused={p.tugOfWarPaused}
        tugOfWarMuted={p.tugOfWarMuted}
        onTugOfWarHud={p.setTugOfWarHud}
        onTugOfWarLoopNext={p.handleTugOfWarLoopNext}
        dominoChainPlan={p.dominoChainPlan}
        dominoChainRunSeq={p.dominoChainRunSeq}
        dominoChainPaused={p.dominoChainPaused}
        dominoChainMuted={p.dominoChainMuted}
        onDominoChainHud={p.setDominoChainHud}
        onDominoChainLoopNext={p.handleDominoChainLoopNext}
        squeezeGatePlan={p.squeezeGatePlan}
        squeezeGateRunSeq={p.squeezeGateRunSeq}
        squeezeGatePaused={p.squeezeGatePaused}
        squeezeGateMuted={p.squeezeGateMuted}
        onSqueezeGateHud={p.setSqueezeGateHud}
        onSqueezeGateLoopNext={p.handleSqueezeGateLoopNext}
        fragileBridgePlan={p.fragileBridgePlan}
        fragileBridgeRunSeq={p.fragileBridgeRunSeq}
        fragileBridgePaused={p.fragileBridgePaused}
        fragileBridgeMuted={p.fragileBridgeMuted}
        onFragileBridgeHud={p.setFragileBridgeHud}
        onFragileBridgeLoopNext={p.handleFragileBridgeLoopNext}
        rescueTeamPlan={p.rescueTeamPlan}
        rescueTeamRunSeq={p.rescueTeamRunSeq}
        rescueTeamPaused={p.rescueTeamPaused}
        rescueTeamMuted={p.rescueTeamMuted}
        onRescueTeamHud={p.setRescueTeamHud}
        onRescueTeamLoopNext={p.handleRescueTeamLoopNext}
      />

      {p.visual.tiltShift && (
        <div
          className="fixed inset-0 z-10 pointer-events-none"
          style={{ background: 'linear-gradient(to bottom, rgba(11,16,23,0.34) 0%, transparent 18%, transparent 82%, rgba(11,16,23,0.34) 100%)' }}
        />
      )}

      {p.spelling.active && p.spellingHud && !guessSoundActive && !shadowQuizActive && !colorModeActive && !garageMatchActive && !convoyOrderActive && !crashRaceActive && !escapeRunActive && !tugOfWarActive && !dominoChainActive && !squeezeGateActive && !fragileBridgeActive && !rescueTeamActive && <WordBuilderHUD state={p.spellingHud} shortMode={p.recordAspect === '9:16'} />}
      {p.quiz.active && !p.spelling.active && !guessSoundActive && !shadowQuizActive && !colorModeActive && !garageMatchActive && !convoyOrderActive && !crashRaceActive && !escapeRunActive && !tugOfWarActive && !dominoChainActive && !squeezeGateActive && !fragileBridgeActive && !rescueTeamActive && <QuizHUD quiz={p.quiz} lang={p.spelling.voiceLang === 'id' ? 'id' : 'en'} shortMode={p.recordAspect === '9:16'} />}
      {guessSoundActive && p.guessSoundHud && (
        <GuessSoundHUD
          hud={p.guessSoundHud}
          shortMode={p.recordAspect === '9:16'}
          compactTop={p.hideAllUiForLive || p.isRecordingVideo}
          onStop={p.hideAllUiForLive || p.isRecordingVideo ? undefined : p.handleStopGuessSound}
        />
      )}
      {shadowQuizActive && p.shadowQuizHud && (
        <ShadowQuizHUD
          hud={p.shadowQuizHud}
          shortMode={p.recordAspect === '9:16'}
          compactTop={p.hideAllUiForLive || p.isRecordingVideo}
          onStop={p.hideAllUiForLive || p.isRecordingVideo ? undefined : p.handleStopShadowQuiz}
        />
      )}
      {colorModeActive && p.colorModeHud && (
        <ColorModeHUD
          hud={p.colorModeHud}
          shortMode={p.recordAspect === '9:16'}
          compactTop={p.hideAllUiForLive || p.isRecordingVideo}
          onStop={p.hideAllUiForLive || p.isRecordingVideo ? undefined : p.handleStopColorMode}
        />
      )}
      {garageMatchActive && p.garageMatchHud && (
        <GarageMatchHUD
          hud={p.garageMatchHud}
          shortMode={p.recordAspect === '9:16'}
          compactTop={p.hideAllUiForLive || p.isRecordingVideo}
          onStop={p.hideAllUiForLive || p.isRecordingVideo ? undefined : p.handleStopGarageMatch}
        />
      )}
      {convoyOrderActive && p.convoyOrderHud && (
        <ConvoyOrderHUD
          hud={p.convoyOrderHud}
          shortMode={p.recordAspect === '9:16'}
          compactTop={p.hideAllUiForLive || p.isRecordingVideo}
          onStop={p.hideAllUiForLive || p.isRecordingVideo ? undefined : p.handleStopConvoyOrder}
        />
      )}
      {crashRaceActive && p.crashRaceHud && !p.hideAllUiForLive && !p.isRecordingVideo && (
        <CrashRaceHUD
          hud={p.crashRaceHud}
          shortMode={p.recordAspect === '9:16'}
          compactTop={p.hideAllUiForLive || p.isRecordingVideo}
          paused={p.crashRacePaused}
          muted={p.crashRaceMuted}
          autoLoop={p.crashRaceAutoLoop}
          onToggleAutoLoop={p.onToggleCrashRaceAutoLoop}
          onTogglePaused={p.onToggleCrashRacePaused}
          onToggleMuted={p.onToggleCrashRaceMuted}
          onRestart={p.handleRestartCrashRace}
          onStop={p.handleStopCrashRace}
        />
      )}
      {escapeRunActive && p.escapeRunHud && !p.hideAllUiForLive && !p.isRecordingVideo && (
        <EscapeRunHUD
          hud={p.escapeRunHud}
          shortMode={p.recordAspect === '9:16'}
          compactTop={p.hideAllUiForLive || p.isRecordingVideo}
          paused={p.escapeRunPaused}
          muted={p.escapeRunMuted}
          autoLoop={p.escapeRunAutoLoop}
          onToggleAutoLoop={p.onToggleEscapeRunAutoLoop}
          onTogglePaused={p.onToggleEscapeRunPaused}
          onToggleMuted={p.onToggleEscapeRunMuted}
          onRestart={p.handleRestartEscapeRun}
          onStop={p.handleStopEscapeRun}
        />
      )}
      {tugOfWarActive && p.tugOfWarHud && !p.hideAllUiForLive && !p.isRecordingVideo && (
        <TugOfWarHUD
          hud={p.tugOfWarHud}
          shortMode={p.recordAspect === '9:16'}
          compactTop={p.hideAllUiForLive || p.isRecordingVideo}
          paused={p.tugOfWarPaused}
          muted={p.tugOfWarMuted}
          autoLoop={p.tugOfWarAutoLoop}
          onToggleAutoLoop={p.onToggleTugOfWarAutoLoop}
          onTogglePaused={p.onToggleTugOfWarPaused}
          onToggleMuted={p.onToggleTugOfWarMuted}
          onRestart={p.handleRestartTugOfWar}
          onStop={p.handleStopTugOfWar}
        />
      )}
      {dominoChainActive && p.dominoChainHud && !p.hideAllUiForLive && !p.isRecordingVideo && (
        <DominoChainHUD
          hud={p.dominoChainHud}
          shortMode={p.recordAspect === '9:16'}
          compactTop={p.hideAllUiForLive || p.isRecordingVideo}
          paused={p.dominoChainPaused}
          muted={p.dominoChainMuted}
          autoLoop={p.dominoChainAutoLoop}
          onToggleAutoLoop={p.onToggleDominoChainAutoLoop}
          onTogglePaused={p.onToggleDominoChainPaused}
          onToggleMuted={p.onToggleDominoChainMuted}
          onRestart={p.handleRestartDominoChain}
          onStop={p.handleStopDominoChain}
        />
      )}
      {squeezeGateActive && p.squeezeGateHud && !p.hideAllUiForLive && !p.isRecordingVideo && (
        <SqueezeGateHUD
          hud={p.squeezeGateHud}
          shortMode={p.recordAspect === '9:16'}
          compactTop={p.hideAllUiForLive || p.isRecordingVideo}
          paused={p.squeezeGatePaused}
          muted={p.squeezeGateMuted}
          autoLoop={p.squeezeGateAutoLoop}
          onToggleAutoLoop={p.onToggleSqueezeGateAutoLoop}
          onTogglePaused={p.onToggleSqueezeGatePaused}
          onToggleMuted={p.onToggleSqueezeGateMuted}
          onRestart={p.handleRestartSqueezeGate}
          onStop={p.handleStopSqueezeGate}
        />
      )}
      {fragileBridgeActive && p.fragileBridgeHud && !p.hideAllUiForLive && !p.isRecordingVideo && (
        <FragileBridgeHUD
          hud={p.fragileBridgeHud}
          shortMode={p.recordAspect === '9:16'}
          compactTop={p.hideAllUiForLive || p.isRecordingVideo}
          paused={p.fragileBridgePaused}
          muted={p.fragileBridgeMuted}
          autoLoop={p.fragileBridgeAutoLoop}
          onToggleAutoLoop={p.onToggleFragileBridgeAutoLoop}
          onTogglePaused={p.onToggleFragileBridgePaused}
          onToggleMuted={p.onToggleFragileBridgeMuted}
          onRestart={p.handleRestartFragileBridge}
          onStop={p.handleStopFragileBridge}
        />
      )}
      {rescueTeamActive && p.rescueTeamHud && !p.hideAllUiForLive && !p.isRecordingVideo && (
        <RescueTeamHUD
          hud={p.rescueTeamHud}
          shortMode={p.recordAspect === '9:16'}
          compactTop={p.hideAllUiForLive || p.isRecordingVideo}
          paused={p.rescueTeamPaused}
          muted={p.rescueTeamMuted}
          autoLoop={p.rescueTeamAutoLoop}
          onToggleAutoLoop={p.onToggleRescueTeamAutoLoop}
          onTogglePaused={p.onToggleRescueTeamPaused}
          onToggleMuted={p.onToggleRescueTeamMuted}
          onRestart={p.handleRestartRescueTeam}
          onStop={p.handleStopRescueTeam}
        />
      )}
      {p.tourMomentsPlan && p.tourMomentHud && p.mode === 'play' && (
        <TourMomentHUD hud={p.tourMomentHud} shortMode={p.recordAspect === '9:16'} />
      )}

      {p.mode === 'play' && p.battleSettings.active && p.battleHud && (
        <BattleViewportOverlays
          battleSettings={p.battleSettings}
          battleHud={p.battleHud}
          heroHitMarker={p.heroHitMarker}
          recordAspect={p.recordAspect}
          isRecordingVideo={p.isRecordingVideo}
          hideAllUiForLive={p.hideAllUiForLive}
          telemetry={p.telemetry}
          viewportRef={p.viewportRef}
          setBattleSettings={p.setBattleSettings}
          handleStopBattle={p.handleStopBattle}
          handleShuffleBattleZone={p.handleShuffleBattleZone}
        />
      )}
    </>
  );
}
