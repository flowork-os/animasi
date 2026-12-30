import type { Dispatch, SetStateAction } from 'react';
import { LiveOverlays } from '../../components/LiveStudioModal.tsx';
import { buildBirthdayBanner, GLOBAL_LANGUAGES, type BirthdaySettings, type BrandingSettings, type GlobalLangCode } from '../../sim/studioPro.ts';
import { formatCountdownSec } from '../../sim/battle.ts';
import type { SpellingHudState } from '../../components/SpellingPanel.tsx';
import type { AdBillboardsConfig } from '../../sim/adBillboards.ts';
import type { AppMode, LiveStudioSettings, RunSettings, SceneObject, SpellingSettings } from '../../sim/types.ts';
import type { EduPopupState } from '../hooks/useEduPopupsAndQuiz.ts';

interface StudioOverlaysProps {
  mode: AppMode;
  recordAspect: '16:9' | '9:16';
  isRecordingVideo: boolean;
  hideAllUiForLive: boolean;
  liveSettings: LiveStudioSettings;
  liveFocusedObj: SceneObject | null;
  gateCount: number;
  nowPlayingTitle: string | null;
  birthdaySettings: BirthdaySettings;
  birthdayFinale: { name: string; message: string; seq: number } | null;
  spelling: SpellingSettings;
  spellingHud: SpellingHudState | null;
  globalLang: GlobalLangCode;
  driverCtaMsg: string | null;
  rescueModeActive: boolean;
  rescueSubtitle: string | null;
  activeViewerBadge: { viewer: string; word: string } | null;
  brandingSettings: BrandingSettings;
  eduPopup: EduPopupState | null;
  battleActive: boolean;
  adBillboardsConfig: AdBillboardsConfig;
  autoRecStatus: { active: boolean; remainingSec: number; clipNum: number; looping: boolean };
  elimRace: { active: boolean; racerIds: string[]; headingYaw: number; secLeft: number };
  runSettings: RunSettings;
  isTrackMode?: boolean;
  toastMsg: string | null;
  setLiveSettings: Dispatch<SetStateAction<LiveStudioSettings>>;
  setLiveModalOpen: Dispatch<SetStateAction<boolean>>;
  setElimRace: Dispatch<SetStateAction<{ active: boolean; racerIds: string[]; headingYaw: number; secLeft: number }>>;
  setRunSettings: Dispatch<SetStateAction<RunSettings>>;
  handleToggleRecordVideo: () => void;
}

export function StudioOverlays(p: StudioOverlaysProps) {
  return (
    <>
      {p.liveSettings.active && (
        <LiveOverlays
          settings={p.liveSettings}
          focusedObj={p.liveFocusedObj}
          gateCount={p.gateCount}
          nowPlayingTitle={p.nowPlayingTitle}
          onExitLive={() => p.setLiveSettings((s) => ({ ...s, active: false }))}
          onOpenOperator={() => p.setLiveModalOpen(true)}
        />
      )}

      {p.birthdaySettings.active && !p.birthdayFinale && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 z-30 pointer-events-none text-center bg-gradient-to-r from-pink-500 via-amber-400 to-sky-500 border-4 border-white shadow-2xl ${
            p.recordAspect === '9:16' ? 'px-3.5 py-1.5 rounded-xl max-w-[min(calc(100vh*9/16-28px),90vw)]' : 'px-6 py-2 rounded-2xl max-w-[90vw]'
          } ${p.spelling.active && p.spellingHud ? (p.recordAspect === '9:16' ? 'top-40' : 'top-44') : 'top-20'}`}
        >
          <div className={`${p.recordAspect === '9:16' ? 'text-xs sm:text-sm leading-tight' : 'text-lg sm:text-2xl whitespace-nowrap'} font-black text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]`}>
            {buildBirthdayBanner(p.birthdaySettings, p.globalLang)}
          </div>
        </div>
      )}

      {p.birthdayFinale && (
        <div
          key={p.birthdayFinale.seq}
          className={`fixed left-1/2 -translate-x-1/2 -translate-y-1/2 z-40 pointer-events-none text-center rounded-3xl bg-gradient-to-br from-pink-600/95 via-amber-500/95 to-purple-600/95 border-4 border-yellow-200 ring-4 ring-yellow-300/45 shadow-[0_0_55px_rgba(250,204,21,0.75)] ${
            p.recordAspect === '9:16' ? 'top-[43%] w-[min(calc(100vh*9/16-36px),88vw)] px-4 py-4' : 'top-[46%] max-w-[min(640px,88vw)] px-8 py-5'
          }`}
        >
          <div className={`${p.recordAspect === '9:16' ? 'text-[10px]' : 'text-xs sm:text-sm'} font-extrabold uppercase tracking-[0.2em] text-yellow-200 drop-shadow`}>
            {p.birthdayFinale.message}
          </div>
          <div className={`${p.recordAspect === '9:16' ? 'text-3xl sm:text-4xl' : 'text-4xl sm:text-6xl'} font-black text-white tracking-wider drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)] mt-1 break-words`}>
            {p.birthdayFinale.name}!
          </div>
          <div className={`mt-2 inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-xl bg-slate-950/65 text-yellow-200 font-bold leading-snug ${p.recordAspect === '9:16' ? 'text-[10px]' : 'text-[11px]'}`}>
            <span>{GLOBAL_LANGUAGES[p.globalLang].birthdayTemplate(p.birthdayFinale.name)}</span>
          </div>
        </div>
      )}

      {p.driverCtaMsg && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 z-40 pointer-events-none rounded-2xl bg-white text-slate-950 border-4 border-amber-400 shadow-2xl flex items-center gap-2.5 ${
            p.recordAspect === '9:16' ? 'bottom-[18%] w-[min(calc(100vh*9/16-32px),90vw)] px-3.5 py-2' : 'bottom-28 max-w-[min(680px,90vw)] px-5 py-2.5'
          }`}
        >
          <span className={`shrink-0 rounded-full bg-rose-500 text-white flex items-center justify-center font-black ${p.recordAspect === '9:16' ? 'w-7 h-7 text-xs' : 'w-8 h-8 text-xs'}`}>!</span>
          <div className={`${p.recordAspect === '9:16' ? 'text-[11px]' : 'text-xs sm:text-sm'} font-extrabold leading-snug`}>{p.driverCtaMsg}</div>
        </div>
      )}

      {p.rescueModeActive && p.rescueSubtitle && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 z-30 pointer-events-none px-4 py-2 rounded-xl bg-slate-950/92 border-2 border-amber-400 text-amber-200 font-extrabold shadow-xl text-center ${
            p.recordAspect === '9:16' ? 'bottom-[18%] max-w-[min(calc(100vh*9/16-32px),90vw)] text-xs' : `${p.mode === 'editor' && !p.hideAllUiForLive ? 'bottom-52' : 'bottom-24'} text-sm sm:text-base`
          }`}
        >
          {p.rescueSubtitle}
        </div>
      )}

      {p.activeViewerBadge && p.spelling.active && (
        <div className="fixed top-36 left-1/2 -translate-x-1/2 z-30 pointer-events-none px-4 py-1 rounded-full bg-emerald-500/95 text-slate-950 text-xs font-extrabold shadow-lg">
          {GLOBAL_LANGUAGES[p.globalLang].requestPrefix} @{p.activeViewerBadge.viewer}
        </div>
      )}

      {p.brandingSettings.enabled && (
        <>
          <div className="fixed bottom-4 left-4 z-30 pointer-events-none flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0d131c]/88 border border-slate-500/40 shadow-lg">
            <span className="w-1.5 h-6 rounded-full" style={{ backgroundColor: p.brandingSettings.accentColor }} />
            {p.brandingSettings.logoDataUrl && <img src={p.brandingSettings.logoDataUrl} alt="" className="w-6 h-6 rounded object-cover" />}
            <span className="text-xs font-extrabold tracking-wide text-slate-100 uppercase">{p.brandingSettings.channelName}</span>
          </div>
          {p.brandingSettings.showCta && p.brandingSettings.ctaText && (
            <div className="fixed bottom-4 right-4 z-30 pointer-events-none px-3.5 py-1.5 rounded-lg text-xs font-extrabold uppercase text-slate-950 shadow-lg" style={{ backgroundColor: p.brandingSettings.accentColor }}>
              {p.brandingSettings.ctaText}
            </div>
          )}
        </>
      )}

      {p.eduPopup && !p.spelling.active && !p.battleActive && (
        <div
          key={p.eduPopup.seq}
          className={`fixed top-20 left-1/2 -translate-x-1/2 z-40 pointer-events-none flex items-center gap-3 rounded-2xl border-4 border-white shadow-2xl ${p.recordAspect === '9:16' ? 'px-4 py-2 max-w-[min(calc(100vh*9/16-28px),90vw)]' : 'px-6 py-3'}`}
          style={{ backgroundColor: p.eduPopup.color }}
        >
          <span className={`${p.recordAspect === '9:16' ? 'text-3xl' : 'text-5xl'} font-black leading-none text-white drop-shadow-[0_3px_4px_rgba(0,0,0,0.45)]`}>{p.eduPopup.big}</span>
          <div className="flex flex-col leading-tight min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-widest text-white/90">{p.eduPopup.tag}</span>
            <span className={`${p.recordAspect === '9:16' ? 'text-lg' : 'text-2xl'} font-black text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.4)] truncate`}>{p.eduPopup.label}</span>
          </div>
        </div>
      )}

      {p.recordAspect === '9:16' && !p.liveSettings.active && (
        <div className="fixed inset-0 z-10 flex items-center justify-center pointer-events-none" aria-label="9:16 Frame">
          <div className={`flex-1 h-full ${p.isRecordingVideo ? 'bg-slate-950/65' : 'bg-slate-950/48'}`} />
          <div className={`relative h-full aspect-[9/16] border-2 ${p.isRecordingVideo ? 'border-solid border-rose-500/80 shadow-[0_0_24px_rgba(244,63,94,0.35)]' : 'border-dashed border-amber-300/85'}`}>
            {!p.isRecordingVideo && p.adBillboardsConfig.showShortsSafeZone !== false && (
              <>
                <div className="absolute right-0 bottom-[22%] w-[18%] h-[42%] bg-rose-500/12 border-l border-y border-dashed border-rose-400/50 rounded-l-md flex items-center justify-center">
                  <span className="-rotate-90 text-[9px] font-bold tracking-wider uppercase text-rose-200/80 whitespace-nowrap">UI Shorts</span>
                </div>
                <div className="absolute inset-x-0 bottom-0 h-[18%] bg-rose-500/12 border-t border-dashed border-rose-400/50 flex items-start justify-center pt-1.5">
                  <span className="text-[9px] font-bold tracking-wider uppercase text-rose-200/80">Area Caption Shorts — Iklan Aman di Tengah Atas</span>
                </div>
              </>
            )}
          </div>
          <div className={`flex-1 h-full ${p.isRecordingVideo ? 'bg-slate-950/65' : 'bg-slate-950/48'}`} />
        </div>
      )}

      {!p.liveSettings.active && p.isRecordingVideo && (
        <div className="fixed top-3 right-3 z-50 flex items-center gap-1.5 pointer-events-auto">
          {p.autoRecStatus.active && (
            <span className="px-2 py-1 rounded-full bg-slate-950/85 border border-rose-500/60 text-[10px] font-mono-num font-black text-rose-100 shadow-lg" aria-label="Recording Countdown">
              {p.autoRecStatus.looping ? `#${p.autoRecStatus.clipNum} · ` : ''}{formatCountdownSec(p.autoRecStatus.remainingSec)}
            </span>
          )}
          <button type="button" onClick={p.handleToggleRecordVideo} aria-label="Stop Recording" className="w-8 h-8 rounded-full bg-red-600/85 hover:bg-red-500 border border-white/40 flex items-center justify-center shadow-lg animate-pulse cursor-pointer">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-white" />
          </button>
        </div>
      )}

      {p.elimRace.active && !p.liveSettings.active && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-xl bg-rose-950/90 border border-rose-400/70 text-rose-100 text-xs font-extrabold shadow-2xl flex items-center gap-3 pointer-events-auto">
          <span className="tracking-wider uppercase">ELIMINATION · 00:{String(p.elimRace.secLeft).padStart(2, '0')} · {p.elimRace.racerIds.length} tersisa</span>
          <button type="button" onClick={() => p.setElimRace({ active: false, racerIds: [], headingYaw: 0, secLeft: 0 })} className="px-2 py-0.5 rounded bg-slate-950/80 hover:bg-slate-900 text-rose-200 text-[10px] font-bold cursor-pointer">Stop</button>
        </div>
      )}

      {p.runSettings.drawingTrack && p.mode === 'editor' && !p.liveSettings.active && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-lg bg-sky-500 text-slate-950 text-xs font-bold shadow-xl flex items-center gap-3 pointer-events-auto">
          <span>Mode Gambar Lintasan: Klik tanah untuk menambah titik</span>
          {!p.isTrackMode && (
            <button type="button" onClick={() => p.setRunSettings((r) => ({ ...r, drawingTrack: false }))} className="px-2 py-0.5 rounded bg-slate-950 text-white text-[10px] cursor-pointer">Selesai</button>
          )}
        </div>
      )}

      {p.toastMsg && !p.liveSettings.active && !p.battleActive && !p.isRecordingVideo && (
        <div
          role="status"
          className={`fixed left-1/2 -translate-x-1/2 z-40 text-center px-4 py-2 rounded-lg bg-[#101722]/96 border border-amber-500/50 text-xs font-medium text-slate-100 shadow-2xl pointer-events-none ${
            p.mode === 'editor' ? 'bottom-[198px]' : p.recordAspect === '9:16' ? 'bottom-11' : 'bottom-36'
          } ${p.recordAspect === '9:16' ? 'max-w-[min(calc(100vh*9/16-28px),90vw)]' : 'max-w-[90vw]'}`}
        >
          {p.toastMsg}
        </div>
      )}
    </>
  );
}
