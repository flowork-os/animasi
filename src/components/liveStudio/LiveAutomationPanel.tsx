import type { LiveStudioSettings } from '../../sim/types.ts';

export function LiveAutomationPanel({
  settings,
  onUpdate,
}: {
  settings: LiveStudioSettings;
  onUpdate: (patch: Partial<LiveStudioSettings>) => void;
}) {
  return (
    <div className="space-y-2 p-2.5 rounded-lg bg-slate-900/70 border border-slate-700/50">
      <div className="text-[11px] font-bold text-slate-200">Kamera &amp; Lingkungan Otomatis</div>

      <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
        <span>Auto-Camera Director</span>
        <input
          type="checkbox"
          checked={settings.autoCamera}
          onChange={(e) => onUpdate({ autoCamera: e.target.checked })}
          className="accent-emerald-500"
        />
      </label>
      {settings.autoCamera && (
        <label className="block text-[11px] text-slate-400">
          <div className="flex justify-between">
            <span>Interval ganti sudut</span>
            <span className="font-mono-num text-amber-300">{settings.camIntervalSec} dtk</span>
          </div>
          <input
            type="range"
            min={6}
            max={20}
            step={1}
            value={settings.camIntervalSec}
            onChange={(e) => onUpdate({ camIntervalSec: Number(e.target.value) })}
            className="w-full studio-range"
          />
        </label>
      )}

      <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
        <span>Rotasi Siang → Malam</span>
        <input
          type="checkbox"
          checked={settings.autoDayNight}
          onChange={(e) => onUpdate({ autoDayNight: e.target.checked })}
          className="accent-emerald-500"
        />
      </label>
      {settings.autoDayNight && (
        <select
          value={settings.dayCycleMin}
          onChange={(e) => onUpdate({ dayCycleMin: Number(e.target.value) })}
          className="w-full px-2 py-1 rounded bg-slate-800 border border-slate-600/50 text-xs text-slate-200"
        >
          <option value={5}>1 siklus = 5 menit</option>
          <option value={15}>1 siklus = 15 menit</option>
          <option value={30}>1 siklus = 30 menit</option>
        </select>
      )}

      <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
        <span>Auto-Reset Peti &amp; Cone</span>
        <input
          type="checkbox"
          checked={settings.autoResetDestructibles}
          onChange={(e) => onUpdate({ autoResetDestructibles: e.target.checked })}
          className="accent-emerald-500"
        />
      </label>
      {settings.autoResetDestructibles && (
        <label className="block text-[11px] text-slate-400">
          <div className="flex justify-between">
            <span>Pulih otomatis tiap</span>
            <span className="font-mono-num text-amber-300">{settings.resetIntervalSec} dtk</span>
          </div>
          <input
            type="range"
            min={8}
            max={30}
            step={1}
            value={settings.resetIntervalSec}
            onChange={(e) => onUpdate({ resetIntervalSec: Number(e.target.value) })}
            className="w-full studio-range"
          />
        </label>
      )}

      <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
        <span>Auto-Scene Rotation</span>
        <input
          type="checkbox"
          checked={settings.autoSceneRotation}
          onChange={(e) => onUpdate({ autoSceneRotation: e.target.checked })}
          className="accent-emerald-500"
        />
      </label>
      {settings.autoSceneRotation && (
        <select
          value={settings.sceneIntervalMin}
          onChange={(e) => onUpdate({ sceneIntervalMin: Number(e.target.value) })}
          className="w-full px-2 py-1 rounded bg-slate-800 border border-slate-600/50 text-xs text-slate-200"
        >
          <option value={5}>Ganti preset tiap 5 menit</option>
          <option value={15}>Ganti preset tiap 15 menit</option>
          <option value={30}>Ganti preset tiap 30 menit</option>
        </select>
      )}

      <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
        <span>Anti-Stuck &amp; Auto-Respawn</span>
        <input
          type="checkbox"
          checked={settings.antiStuck}
          onChange={(e) => onUpdate({ antiStuck: e.target.checked })}
          className="accent-emerald-500"
        />
      </label>
    </div>
  );
}
