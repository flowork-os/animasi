import type { HudTelemetry, SceneObject } from '../../sim/types.ts';

export function VehicleQuickBar(props: {
  telemetry: HudTelemetry;
  primaryVeh?: SceneObject;
  secondaryVeh?: SceneObject;
  autoTraffic: boolean;
  crashSlowMo: boolean;
  stormActive: boolean;
  onSwitchVehicle?: (id: string) => void;
  onToggleAutoTraffic?: (enabled: boolean) => void;
  onToggleSlowMo?: (enabled: boolean) => void;
  onToggleStorm?: () => void;
}) {
  const { telemetry, primaryVeh, secondaryVeh } = props;
  if (!props.onSwitchVehicle && !props.onToggleAutoTraffic) return null;

  return (
    <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0d131c]/90 border border-slate-500/30 shadow-lg w-fit flex-wrap">
      {props.onSwitchVehicle && primaryVeh && (
        <button
          type="button"
          onClick={() => props.onSwitchVehicle!(primaryVeh.id)}
          className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${
            telemetry.activeObjectName === primaryVeh.name
              ? 'bg-emerald-500 text-slate-950'
              : 'text-emerald-300 hover:bg-emerald-500/20'
          }`}
        >
          ★ {primaryVeh.name}
        </button>
      )}
      {props.onSwitchVehicle && secondaryVeh && (
        <button
          type="button"
          onClick={() => props.onSwitchVehicle!(secondaryVeh.id)}
          className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${
            telemetry.activeObjectName === secondaryVeh.name
              ? 'bg-sky-500 text-slate-950'
              : 'text-sky-300 hover:bg-sky-500/20'
          }`}
        >
          ◆ {secondaryVeh.name}
        </button>
      )}
      {props.onToggleAutoTraffic && (
        <button
          type="button"
          onClick={() => props.onToggleAutoTraffic!(!props.autoTraffic)}
          title="Atur kendaraan lain jalan atau berhenti"
          aria-label={props.autoTraffic ? 'Mobil Lain Jalan' : 'Mobil Lain Berhenti'}
          className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer transition-colors ${
            props.autoTraffic
              ? 'bg-amber-500/25 text-amber-200 border border-amber-400/40 hover:bg-amber-500/35'
              : 'bg-rose-500/25 text-rose-200 border border-rose-400/40 hover:bg-rose-500/35'
          }`}
        >
          {props.autoTraffic ? 'Mobil Lain: Jalan' : 'Mobil Lain: Berhenti'}
        </button>
      )}
      {props.onToggleSlowMo && (
        <button
          type="button"
          onClick={() => props.onToggleSlowMo!(!props.crashSlowMo)}
          title="Slow-motion saat tabrakan besar"
          className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer transition-colors ${
            props.crashSlowMo
              ? 'bg-sky-500/25 text-sky-200 border border-sky-400/40 hover:bg-sky-500/35'
              : 'text-slate-400 hover:bg-slate-700/60'
          }`}
        >
          Slow-Mo: {props.crashSlowMo ? 'ON' : 'OFF'}
        </button>
      )}
      {props.onToggleStorm && (
        <button
          type="button"
          onClick={props.onToggleStorm}
          title="Cuaca badai petir & hujan lebat"
          className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer transition-colors ${
            props.stormActive
              ? 'bg-indigo-500/40 text-indigo-100 border border-indigo-300/50'
              : 'text-slate-300 hover:bg-slate-700/60'
          }`}
        >
          Badai: {props.stormActive ? 'ON' : 'OFF'}
        </button>
      )}
    </div>
  );
}
