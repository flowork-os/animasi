import { AudioMusicPanel, InfoHelpModal, SaveMapModal, VideoClipsModal, VisualStudioPanel } from '../../components/Modals.tsx';
import { ImportWizardModal } from '../../components/ImportWizardModal.tsx';
import { LiveStudioModal } from '../../components/LiveStudioModal.tsx';
import { AdBillboardsModal } from '../../components/AdBillboardsModal.tsx';
import { ProStudioModal } from '../../components/ProStudioModal.tsx';
import { ThumbnailStudioModal } from '../../components/ThumbnailStudioModal.tsx';
import { HighlightReelModal } from '../../components/HighlightReelModal.tsx';
import { getKidsThemePatch } from '../../sim/pluggable.ts';
import { isPlaygroundAsset } from '../../sim/playground.ts';
import { buildBirthdayBanner, GLOBAL_LANGUAGES } from '../../sim/studioPro.ts';
import type { StudioModalsHostProps } from './StudioModalsTypes.ts';

export function StudioModalsHost(p: StudioModalsHostProps) {
  return (
    <>
      {p.visualOpen && !p.liveSettings.active && (
        <VisualStudioPanel visual={p.visual} onUpdate={(patch) => p.setVisual((v) => ({ ...v, ...patch }))} onResetCamera={() => p.viewportRef.current?.resetCamera()} onClose={() => p.setVisualOpen(false)} />
      )}
      {p.audioOpen && (
        <AudioMusicPanel
          settings={p.audioSettings} tracks={p.musicTracks} activeIdx={p.activeTrackIdx} playing={p.musicPlaying}
          onUpdate={(patch) => p.setAudioSettings((a) => ({ ...a, ...patch }))} onAddTracks={p.handleAddMusicTracks}
          onRescanFolder={() => void p.handleRescanMusicFolder(false)} rescanningFolder={p.rescanningMusic}
          onRemoveTrack={p.handleRemoveTrack} onSelectTrack={p.handleSelectTrack} onTogglePlay={p.handleToggleMusicPlay}
          onNextTrack={p.handleNextTrack} onPrevTrack={p.handlePrevTrack} onTestSfx={(kind) => p.audioEngine.playSfxPreview(kind)}
          sfxStats={p.sfxStats} onRescanSfx={() => void p.handleRescanSfxFolder()} rescanningSfx={p.rescanningSfx} onClose={() => p.setAudioOpen(false)}
        />
      )}
      {p.liveModalOpen && (
        <LiveStudioModal
          settings={p.liveSettings}
          onUpdate={(patch) => p.setLiveSettings((prev) => { if (patch.visualTheme) p.setVisual((v) => ({ ...v, ...getKidsThemePatch(patch.visualTheme!) })); return { ...prev, ...patch }; })}
          onLoadKidsPreset={p.handleLoadKidsPreset}
          onStartLiveMode={() => { p.audioEngine.unlock(); p.setLiveSettings((s) => ({ ...s, active: true })); p.setRunSettings((r) => ({ ...r, active: true, paused: false, drawingTrack: false })); p.setBrush((b) => ({ ...b, tool: 'none' })); p.setLiveModalOpen(false); }}
          onCaptureThumbnail1080={p.handleCaptureThumbnail1080} onOpenAudio={() => p.setAudioOpen(true)} onClose={() => p.setLiveModalOpen(false)}
        />
      )}
      <AdBillboardsModal open={p.adBillboardsOpen} config={p.adBillboardsConfig} validationReport={p.adValidationReport} onChange={p.setAdBillboardsConfig} onResetFallen={() => p.setAdBillboardsResetNonce((n) => n + 1)} onClose={() => p.setAdBillboardsOpen(false)} onNotify={p.showToast} />
      <ProStudioModal
        open={p.proOpen} onClose={() => p.setProOpen(false)} globalLang={p.globalLang}
        onChangeLang={(lang) => { p.setGlobalLang(lang); p.setSpelling((s) => ({ ...s, voiceLang: lang === 'id' ? 'id' : 'en' })); p.showToast(`Bahasa suara: ${GLOBAL_LANGUAGES[lang].label}`); }}
        phonicsMode={p.phonicsMode} onTogglePhonics={() => p.setPhonicsMode((v) => !v)} cartoonEyes={p.cartoonEyes} onToggleCartoonEyes={() => p.setCartoonEyes((v) => !v)}
        countingDropActive={p.countingDropActive}
        onToggleCountingDrop={() => { const next = !p.countingDropActive; if (next) { p.deactivateAllModesExcept('edu_counting_drop'); p.setMode('play'); } p.setCountingDropActive(next); }}
        onSpawnGarageSet={p.handleSpawnGarageSet} onSpawnPlaygroundSet={p.handleSpawnPlaygroundSet}
        onOpenThumbnailStudio={() => { p.setProOpen(false); p.handleOpenThumbnailStudio(); }}
        rescueModeActive={p.rescueModeActive}
        onToggleRescueMode={() => { const next = !p.rescueModeActive; if (next) { p.deactivateAllModesExcept('edu_rescue'); p.setMode('play'); } else p.setRescueSubtitle(null); p.recordKeyframeRef.current?.('rescue', next ? 'on' : 'off'); p.setRescueModeActive(next); }}
        themeEffect={p.themeEffect} onChangeThemeEffect={(effect) => { p.setThemeEffect(effect); p.recordKeyframeRef.current?.('theme', effect); }}
        birthdaySettings={p.birthdaySettings}
        onChangeBirthday={(next) => {
          const turningOn = next.active && !p.birthdaySettings.active; p.setBirthdaySettings(next);
          if (!turningOn) return;
          p.recordKeyframeRef.current?.('birthday', 'on'); p.audioEngine.unlock();
          if (next.autoSpell ?? true) {
            p.deactivateAllModesExcept('edu_spelling', { keepBirthday: true });
            const safeWord = (next.childName || 'ARKA').trim().toUpperCase();
            p.setSpelling((s) => ({ ...s, active: true, rawInput: safeWord, wordIndex: 0, voiceLang: p.globalLang === 'id' ? 'id' : 'en' }));
            p.setMode('play'); p.setRunSettings((r) => ({ ...r, active: false, paused: false, drawingTrack: false, autoTraffic: false }));
            p.recordKeyframeRef.current?.('word', safeWord);
          }
          p.audioEngine.playBirthdaySongChime(); p.audioEngine.playBirthdayVoice(buildBirthdayBanner(next, p.globalLang), p.globalLang);
        }}
        onPlayBirthdaySong={() => { p.audioEngine.unlock(); p.audioEngine.playBirthdaySongChime(); p.audioEngine.playBirthdayVoice(buildBirthdayBanner(p.birthdaySettings, p.globalLang), p.globalLang); }}
        onStartBirthdayWithSpell={(next) => {
          const safeWord = (next.childName || 'ARKA').trim().toUpperCase();
          p.setBirthdaySettings({ ...next, active: true, autoSpell: true }); p.recordKeyframeRef.current?.('birthday', 'on'); p.recordKeyframeRef.current?.('word', safeWord);
          p.audioEngine.unlock(); p.audioEngine.playBirthdaySongChime(); p.audioEngine.playBirthdayVoice(buildBirthdayBanner(next, p.globalLang), p.globalLang);
          p.setSpelling((s) => ({ ...s, active: true, rawInput: safeWord, wordIndex: 0, voiceLang: p.globalLang === 'id' ? 'id' : 'en' }));
          p.setMode('play'); p.setRunSettings((r) => ({ ...r, active: true, paused: false, drawingTrack: false })); p.setProOpen(false);
          p.setDriverCtaMsg(GLOBAL_LANGUAGES[p.globalLang].ctaNameRequest);
          if (p.ctaTimerRef.current) window.clearTimeout(p.ctaTimerRef.current);
          p.ctaTimerRef.current = window.setTimeout(() => p.setDriverCtaMsg(null), 5500);
          p.showToast(`Pesta & Eja Nama "${safeWord}" dimulai!`);
        }}
        batchStatus={p.batchStatus} onStartBatchShorts={p.handleStartBatchShorts} onStopBatchShorts={p.stopBatchShorts}
        directorRecording={p.directorRecording} directorPlaying={p.directorPlaying} directorKeyframeCount={p.directorKeyframeCount} loadedScript={p.loadedScript}
        onToggleDirectorRecord={p.handleToggleDirectorRecord} onExportDirectorScript={p.handleExportDirectorScript} onImportDirectorScript={p.handleImportDirectorScript} onPlayDirectorScript={p.handlePlayDirectorScript}
        chatQueue={p.chatQueue} onAddChatCommands={p.handleAddChatCommands} onPopNextChat={p.handlePopNextChat}
        onRemoveChatItem={(id) => p.setChatQueue((prev) => prev.filter((item) => item.id !== id))} onClearChatQueue={() => p.setChatQueue([])}
        brandingSettings={p.brandingSettings} onChangeBranding={p.setBrandingSettings}
        onApplyThemePack={p.handleApplyThemePack} onExportThemePackZip={p.handleExportThemePackZip} onImportThemePackZip={p.handleImportThemePackZip}
        runtimePlugins={p.runtimePlugins} onRefreshRuntimePlugins={p.handleRefreshRuntimePlugins} onLoadRuntimePlugin={p.handleLoadRuntimePlugin}
      />
      {p.wizardState && (
        <ImportWizardModal file={p.wizardState.file} defaultKind={p.wizardState.defaultKind} defaultCategory={p.wizardState.defaultCategory} manifest={p.wizardState.manifest} busy={p.wizardState.busy} errorText={p.wizardState.errorText} onConfirm={p.handleConfirmImportWizard} onClose={() => p.setWizardState(null)} />
      )}
      {p.infoOpen && <InfoHelpModal onClose={() => p.setInfoOpen(false)} />}
      {p.saveMapOpen && <SaveMapModal defaultName={p.mapName} onSave={p.handleSaveMapSlot} onClose={() => p.setSaveMapOpen(false)} />}
      {p.clipsOpen && <VideoClipsModal clips={p.videoClips} onDelete={(id) => p.setVideoClips((prev) => prev.filter((c) => c.id !== id))} onOpenThumbnail={(clip) => { p.setClipsOpen(false); p.handleOpenThumbnailStudio(clip); }} onClose={() => p.setClipsOpen(false)} />}
      <ThumbnailStudioModal open={p.thumbStudioOpen} onClose={() => p.setThumbStudioOpen(false)} initialAspect={p.thumbStudioTarget?.aspect ?? p.recordAspect} initialFrameDataUrl={p.thumbStudioTarget?.frameDataUrl} initialMeta={p.thumbStudioTarget?.meta} globalLang={p.globalLang} wordsRaw={p.spelling.rawInput} presetName={p.mapName} channelName={p.brandingSettings.channelName} hasBirthday={p.birthdaySettings.active} birthdayName={p.birthdaySettings.childName} hasPlayground={p.objects.some((o) => isPlaygroundAsset(o.assetId))} onCaptureNewFrame={() => p.viewportRef.current?.captureThumbnail()} onToast={p.showToast} />
      <HighlightReelModal open={p.highlightReelOpen} events={p.highlightEvents} sceneName={p.mapName} onClear={() => p.setHighlightEvents([])} onToast={p.showToast} onClose={() => p.setHighlightReelOpen(false)} />
    </>
  );
}
