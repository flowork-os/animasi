import { getBoardingPromptEn } from '../sim/actorModes.ts';
import type {
  CameraMode,
  HudTelemetry,
  LightMode,
  RecordedLayer,
  SceneObject,
  TurnSignal,
} from '../sim/types.ts';
import { MinimapAndLayers } from './driveHud/MinimapAndLayers.tsx';
import { ActionControlsBar } from './driveHud/ActionControlsBar.tsx';
import { SpeedAndTouch } from './driveHud/SpeedAndTouch.tsx';

interface DriveHUDProps {
  telemetry: HudTelemetry;
  objects: SceneObject[];
  terrainSize: number;
  cameraMode: CameraMode;
  lightMode: LightMode;
  turnSignal: TurnSignal;
  isRecordingLayer: boolean;
  recordedLayers: RecordedLayer[];
  recordAspect: '16:9' | '9:16';
  isRecordingVideo: boolean;
  showControls: boolean;
  onCameraMode: (m: CameraMode) => void;
  onCycleLight: () => void;
  onTurnSignal: (s: TurnSignal) => void;
  onHornDown: () => void;
  onHornUp: () => void;
  onEnterExit: () => void;
  onToggleHitch: () => void;
  onToggleHover: () => void;
  onResetDestructibles: () => void;
  onRepairVehicle: () => void;
  onToggleRecordLayer: () => void;
  onDeleteLayer: (id: string) => void;
  onSwitchVehicle?: (id: string) => void;
  autoTraffic?: boolean;
  onToggleAutoTraffic?: (enabled: boolean) => void;
  crashSlowMo?: boolean;
  onToggleSlowMo?: (enabled: boolean) => void;
  stormActive?: boolean;
  onToggleStorm?: () => void;
  onFireWeapon?: () => void;
  onChangeWeapon?: (weaponId: string) => void;
  battleActive?: boolean;
  onToggleBattle?: () => void;
  onTouchInput: (patch: Partial<{ throttle: number; steer: number; brake: boolean; ascend: number }>) => void;
}

export function DriveHUD(props: DriveHUDProps) {
  const { telemetry, objects, cameraMode, showControls } = props;
  const primaryVeh =
    objects.find((o) => o.interaction === 'character' && o.isMainVehicle) ??
    objects.find((o) => o.interaction === 'character') ??
    objects.find((o) => o.isMainVehicle);
  const secondaryVeh =
    objects.find((o) => o.interaction === 'character' && o.isSecondaryVehicle) ??
    objects.find((o) => o.isSecondaryVehicle);
  const boardingPrompt = getBoardingPromptEn(telemetry.canEnterVehicle, telemetry.canExitVehicle);

  return (
    <div className="fixed inset-0 z-20 pointer-events-none" aria-label="HUD Simulasi">
      {cameraMode === 'cockpit' && !telemetry.isCharacter && (
        <div className="fixed inset-0 pointer-events-none" aria-label="Bingkai Kabin">
          <div className="absolute top-0 inset-x-0 h-10 bg-gradient-to-b from-slate-950/55 via-slate-950/15 to-transparent" />
          <div className="absolute inset-y-0 left-0 w-3.5 bg-gradient-to-r from-slate-950/75 to-transparent" />
          <div className="absolute inset-y-0 right-0 w-3.5 bg-gradient-to-l from-slate-950/75 to-transparent" />
          <div className="absolute bottom-0 inset-x-0 h-14 bg-gradient-to-t from-slate-950/80 via-slate-900/25 to-transparent" />
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[56vw] max-w-[640px] h-5 rounded-t-full border-t-2 border-slate-700/60 bg-slate-950/55" />
        </div>
      )}

      <MinimapAndLayers
        telemetry={telemetry}
        objects={objects}
        terrainSize={props.terrainSize}
        isRecordingLayer={props.isRecordingLayer}
        recordedLayers={props.recordedLayers}
        onToggleRecordLayer={props.onToggleRecordLayer}
        onDeleteLayer={props.onDeleteLayer}
      />

      {(boardingPrompt || telemetry.canHitchTrailer || telemetry.isHitched) && (
        <div className="fixed bottom-[198px] left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 pointer-events-auto">
          {boardingPrompt && (
            <button
              type="button"
              onClick={props.onEnterExit}
              className={`px-4 py-2 rounded-lg text-xs font-extrabold tracking-wide shadow-xl border cursor-pointer transition-transform active:scale-95 ${
                boardingPrompt.action === 'enter'
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-200'
                  : 'bg-[#0b1017]/92 hover:bg-slate-800 text-amber-200 border-amber-400/75'
              }`}
            >
              {boardingPrompt.text}
            </button>
          )}
          {(telemetry.canHitchTrailer || telemetry.isHitched) && (
            <button
              type="button"
              onClick={props.onToggleHitch}
              className="px-3.5 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold shadow-lg cursor-pointer"
            >
              [C] {telemetry.isHitched ? 'Detach Trailer' : 'Hitch Trailer'}
            </button>
          )}
        </div>
      )}

      {showControls && (
        <ActionControlsBar
          telemetry={telemetry}
          objects={objects}
          primaryVeh={primaryVeh}
          secondaryVeh={secondaryVeh}
          cameraMode={cameraMode}
          lightMode={props.lightMode}
          turnSignal={props.turnSignal}
          autoTraffic={props.autoTraffic ?? true}
          crashSlowMo={props.crashSlowMo ?? true}
          stormActive={props.stormActive ?? false}
          battleActive={props.battleActive ?? false}
          onCameraMode={props.onCameraMode}
          onCycleLight={props.onCycleLight}
          onTurnSignal={props.onTurnSignal}
          onHornDown={props.onHornDown}
          onHornUp={props.onHornUp}
          onEnterExit={props.onEnterExit}
          onToggleHitch={props.onToggleHitch}
          onToggleHover={props.onToggleHover}
          onResetDestructibles={props.onResetDestructibles}
          onRepairVehicle={props.onRepairVehicle}
          onSwitchVehicle={props.onSwitchVehicle}
          onToggleAutoTraffic={props.onToggleAutoTraffic}
          onToggleSlowMo={props.onToggleSlowMo}
          onToggleStorm={props.onToggleStorm}
          onFireWeapon={props.onFireWeapon}
          onChangeWeapon={props.onChangeWeapon}
          onToggleBattle={props.onToggleBattle}
          onTouchInput={props.onTouchInput}
        />
      )}

      <SpeedAndTouch telemetry={telemetry} onTouchInput={props.onTouchInput} />
    </div>
  );
}
