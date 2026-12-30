import type { Dispatch, RefObject, SetStateAction } from 'react';
import { BattleMiniControls, HitMarkerOverlay, SniperScopeOverlay } from '../../components/BattlePanel.tsx';
import { BattleGameHud } from '../../components/BattleGameHud.tsx';
import { getBoardingPromptEn } from '../../sim/actorModes.ts';
import type { BattleHudState, BattleSettings, BattleZoneId } from '../../sim/battle.ts';
import type { SimulatorViewportHandle } from '../../engine/SimulatorViewport.tsx';
import type { HudTelemetry } from '../../sim/types.ts';

interface BattleViewportOverlaysProps {
  battleSettings: BattleSettings;
  battleHud: BattleHudState;
  heroHitMarker: { kind: 'hit' | 'kill'; seq: number } | null;
  recordAspect: '16:9' | '9:16';
  isRecordingVideo: boolean;
  hideAllUiForLive: boolean;
  telemetry: HudTelemetry;
  viewportRef: RefObject<SimulatorViewportHandle | null>;
  setBattleSettings: Dispatch<SetStateAction<BattleSettings>>;
  handleStopBattle: () => void;
  handleShuffleBattleZone: (zoneOverride?: BattleZoneId) => void;
}

export function BattleViewportOverlays(p: BattleViewportOverlaysProps) {
  const prompt = !p.isRecordingVideo && !p.hideAllUiForLive && p.battleSettings.manualControl
    ? getBoardingPromptEn(p.telemetry.canEnterVehicle, p.telemetry.canExitVehicle)
    : null;

  return (
    <>
      <BattleGameHud
        state={{ ...p.battleHud, heroUsername: p.battleSettings.heroUsername, showBattleHud: p.battleSettings.showBattleHud !== false }}
        recordAspect={p.recordAspect}
        isRecording={p.isRecordingVideo}
        hideChromeForLive={p.hideAllUiForLive}
      />
      {!p.isRecordingVideo && !p.hideAllUiForLive && (
        <BattleMiniControls
          state={p.battleHud}
          onStop={p.handleStopBattle}
          onUpdateBattle={(patch) => p.setBattleSettings((b) => ({ ...b, ...patch }))}
          onShuffleZone={() => p.handleShuffleBattleZone('random')}
        />
      )}
      <SniperScopeOverlay
        state={{
          ...p.battleHud,
          sniperActive: Boolean(p.battleSettings.autoDirector ? p.battleHud.cameraPreset === 'sniper' : p.battleSettings.sniperMode || p.battleSettings.cameraPreset === 'sniper'),
          cameraPreset: p.battleSettings.autoDirector ? p.battleHud.cameraPreset : p.battleSettings.cameraPreset,
        }}
      />
      <HitMarkerOverlay hit={p.heroHitMarker} />
      {prompt && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-40 pointer-events-auto">
          <button
            type="button"
            onClick={() => p.viewportRef.current?.enterOrExitVehicle()}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold tracking-wide shadow-xl border cursor-pointer transition-transform active:scale-95 ${
              prompt.action === 'enter'
                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-200'
                : 'bg-[#0b1017]/92 hover:bg-slate-800 text-amber-200 border-amber-400/75'
            }`}
          >
            {prompt.text}
          </button>
        </div>
      )}
    </>
  );
}
