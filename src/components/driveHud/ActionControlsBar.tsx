import { Camera, Link2, LogOut, Megaphone, PlaneLanding, Sun } from 'lucide-react';
import type { CameraMode, HudTelemetry, LightMode, SceneObject, TurnSignal } from '../../sim/types.ts';
import { VehicleQuickBar } from './VehicleQuickBar.tsx';
import { WeaponAndStatusControls } from './WeaponAndStatusControls.tsx';

const LIGHT_LABEL: Record<LightMode, string> = {
  off: 'Mati',
  parking: 'Senja',
  low: 'Utama',
  high: 'Jauh',
};

const CAM_MODES: { id: CameraMode; label: string }[] = [
  { id: 'follow', label: 'Ikuti' },
  { id: 'orbit', label: 'Orbit' },
  { id: 'cockpit', label: 'Kabin' },
  { id: 'cinematic', label: 'Sinem' },
  { id: 'top', label: 'Atas' },
];

export function ActionControlsBar(props: {
  telemetry: HudTelemetry;
  objects: SceneObject[];
  primaryVeh?: SceneObject;
  secondaryVeh?: SceneObject;
  cameraMode: CameraMode;
  lightMode: LightMode;
  turnSignal: TurnSignal;
  autoTraffic: boolean;
  crashSlowMo: boolean;
  stormActive: boolean;
  battleActive: boolean;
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
  onSwitchVehicle?: (id: string) => void;
  onToggleAutoTraffic?: (enabled: boolean) => void;
  onToggleSlowMo?: (enabled: boolean) => void;
  onToggleStorm?: () => void;
  onFireWeapon?: () => void;
  onChangeWeapon?: (weaponId: string) => void;
  onToggleBattle?: () => void;
  onTouchInput: (patch: Partial<{ throttle: number; steer: number; brake: boolean; ascend: number }>) => void;
}) {
  const { telemetry, primaryVeh, secondaryVeh } = props;
  return (
    <div className="fixed bottom-3 left-3 flex flex-col gap-1.5 pointer-events-auto max-w-[calc(100vw-260px)]">
      <VehicleQuickBar
        telemetry={telemetry}
        primaryVeh={primaryVeh}
        secondaryVeh={secondaryVeh}
        autoTraffic={props.autoTraffic}
        crashSlowMo={props.crashSlowMo}
        stormActive={props.stormActive}
        onSwitchVehicle={props.onSwitchVehicle}
        onToggleAutoTraffic={props.onToggleAutoTraffic}
        onToggleSlowMo={props.onToggleSlowMo}
        onToggleStorm={props.onToggleStorm}
      />

      <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0d131c]/90 border border-slate-500/30 shadow-lg">
        <Camera className="w-3.5 h-3.5 text-sky-400 mx-1" />
        {CAM_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => props.onCameraMode(m.id)}
            className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
              props.cameraMode === m.id ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:bg-slate-700/60'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0d131c]/90 border border-slate-500/30 shadow-lg flex-wrap">
        <button
          type="button"
          onClick={props.onCycleLight}
          title="Lampu (K)"
          className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
            props.lightMode !== 'off' ? 'bg-amber-500/25 text-amber-300' : 'text-slate-300 hover:bg-slate-700/60'
          }`}
        >
          <Sun className="w-3.5 h-3.5" />
          <span>{LIGHT_LABEL[props.lightMode]}</span>
        </button>
        <button
          type="button"
          onClick={() => props.onTurnSignal(props.turnSignal === 'left' ? 'none' : 'left')}
          className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${
            props.turnSignal === 'left' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-700/60'
          }`}
        >
          ◀ Sein
        </button>
        <button
          type="button"
          onClick={() => props.onTurnSignal(props.turnSignal === 'right' ? 'none' : 'right')}
          className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${
            props.turnSignal === 'right' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-700/60'
          }`}
        >
          Sein ▶
        </button>
        <button
          type="button"
          onPointerDown={props.onHornDown}
          onPointerUp={props.onHornUp}
          onPointerLeave={props.onHornUp}
          title="Klakson (B)"
          className="flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold text-slate-200 hover:bg-slate-700/60 cursor-pointer"
        >
          <Megaphone className="w-3.5 h-3.5 text-amber-400" />
          <span>B</span>
        </button>
        {telemetry.isAircraft ? (
          <>
            <button
              type="button"
              onPointerDown={() => props.onTouchInput({ ascend: 1 })}
              onPointerUp={() => props.onTouchInput({ ascend: 0 })}
              onPointerLeave={() => props.onTouchInput({ ascend: 0 })}
              onPointerCancel={() => props.onTouchInput({ ascend: 0 })}
              title="Tahan untuk Naik (Space)"
              className="flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold bg-sky-500/25 text-sky-200 border border-sky-400/40 hover:bg-sky-500/35 active:bg-sky-500 active:text-slate-950 cursor-pointer"
            >
              <span>▲ Naik</span>
            </button>
            <button
              type="button"
              onPointerDown={() => props.onTouchInput({ ascend: -1 })}
              onPointerUp={() => props.onTouchInput({ ascend: 0 })}
              onPointerLeave={() => props.onTouchInput({ ascend: 0 })}
              onPointerCancel={() => props.onTouchInput({ ascend: 0 })}
              title="Tahan untuk Turun (Shift / Ctrl / C / Q)"
              className="flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold bg-amber-500/25 text-amber-200 border border-amber-400/40 hover:bg-amber-500/35 active:bg-amber-500 active:text-slate-950 cursor-pointer"
            >
              <span>▼ Turun</span>
            </button>
            <button
              type="button"
              onClick={props.onToggleHover}
              title="Mode Melayang (V)"
              className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                telemetry.hoverActive ? 'bg-sky-500 text-slate-950' : 'text-slate-200 hover:bg-slate-700/60'
              }`}
            >
              <PlaneLanding className="w-3.5 h-3.5" />
              <span>Hover</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={props.onToggleHitch}
            title="Sambung/Lepas Trailer (C)"
            className="flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold text-slate-200 hover:bg-slate-700/60 cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>C</span>
          </button>
        )}
        <button
          type="button"
          onClick={props.onEnterExit}
          title="Masuk/Keluar Kendaraan (F)"
          className="flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold text-slate-200 hover:bg-slate-700/60 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5 text-sky-400" />
          <span>F</span>
        </button>
        <WeaponAndStatusControls
          telemetry={telemetry}
          objects={props.objects}
          primaryVeh={primaryVeh}
          battleActive={props.battleActive}
          onFireWeapon={props.onFireWeapon}
          onChangeWeapon={props.onChangeWeapon}
          onToggleBattle={props.onToggleBattle}
          onResetDestructibles={props.onResetDestructibles}
          onRepairVehicle={props.onRepairVehicle}
        />
      </div>

      <div className="text-[11px] font-medium text-slate-200 px-2.5 py-1 rounded-md bg-[#0d131c]/88 border border-slate-500/25 shadow-md whitespace-nowrap">
        {telemetry.isAircraft
          ? 'WASD Terbang · E Senjata · Space Naik · Shift/Ctrl/C/Q Turun · V Hover · F Keluar'
          : 'WASD Kemudi · E Senjata · Space Lompat · B Klakson · K Lampu · R Perbaiki · C Trailer · F Keluar'}
      </div>
    </div>
  );
}
