export function ImportMapFields(props: {
  targetSize: number;
  forwardYawDeg: number;
  skyHorizon: string;
  useWater: boolean;
  waterLevel: number;
  onTargetSizeChange: (size: number) => void;
  onForwardYawChange: (deg: number) => void;
  onSkyHorizonChange: (hex: string) => void;
  onUseWaterChange: (enabled: boolean) => void;
  onWaterLevelChange: (level: number) => void;
}) {
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-3 gap-2">
        <label className="block text-[11px] text-slate-300 space-y-1">
          <span>Skala Peta (m)</span>
          <input
            type="number"
            step={10}
            min={40}
            max={720}
            value={props.targetSize}
            onChange={(e) => props.onTargetSizeChange(Math.max(40, Math.min(720, Number(e.target.value) || 180)))}
            className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-600/50 text-xs font-mono-num text-slate-100"
          />
        </label>
        <label className="block text-[11px] text-slate-300 space-y-1">
          <span>Arah Peta</span>
          <select
            value={props.forwardYawDeg}
            onChange={(e) => props.onForwardYawChange(Number(e.target.value))}
            className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-600/50 text-xs font-mono-num text-slate-100"
          >
            <option value={0}>0°</option>
            <option value={90}>90°</option>
            <option value={180}>180°</option>
            <option value={270}>270°</option>
          </select>
        </label>
        <label className="block text-[11px] text-slate-300 space-y-1">
          <span>Warna Langit</span>
          <input
            type="color"
            value={props.skyHorizon}
            onChange={(e) => props.onSkyHorizonChange(e.target.value)}
            className="w-full h-[30px] rounded border border-slate-600/50 bg-slate-900 cursor-pointer"
          />
        </label>
      </div>
      <div className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-slate-900/80 border border-slate-700/60">
        <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={props.useWater}
            onChange={(e) => props.onUseWaterChange(e.target.checked)}
            className="accent-sky-500"
          />
          <span>Aktifkan Permukaan Air</span>
        </label>
        {props.useWater && (
          <input
            type="number"
            step={0.5}
            value={props.waterLevel}
            onChange={(e) => props.onWaterLevelChange(Number(e.target.value) || 0)}
            className="w-20 px-2 py-1 rounded bg-slate-800 border border-slate-600 text-xs font-mono-num text-slate-100"
          />
        )}
      </div>
      <p className="text-[11px] text-slate-400">
        Permukaan mesh peta otomatis dijadikan pijakan collision (raycast) sehingga kendaraan &amp; stickman mengikuti jalan, jembatan, dan tanjakan di file 3D.
      </p>
    </div>
  );
}
