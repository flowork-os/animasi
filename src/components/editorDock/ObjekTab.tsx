import { Copy, Eye, EyeOff, Focus, Trash2 } from 'lucide-react';
import type { SceneObject } from '../../sim/types.ts';

interface ObjekTabProps {
  objects: SceneObject[];
  selectedId: string | null;
  onSelectObject: (id: string) => void;
  onFocusObject: (id: string) => void;
  onToggleObjVisible: (id: string) => void;
  onDuplicateObj: (id: string) => void;
  onDeleteObj: (id: string) => void;
  onSetVehicleRole?: (id: string, role: 'primary' | 'secondary') => void;
}

export function ObjekTab({
  objects,
  selectedId,
  onSelectObject,
  onFocusObject,
  onToggleObjVisible,
  onDuplicateObj,
  onDeleteObj,
  onSetVehicleRole,
}: ObjekTabProps) {
  return (
    <div className="flex items-stretch gap-2 h-full overflow-x-auto">
      {objects.map((o) => {
        const isSel = o.id === selectedId;
        return (
          <div
            key={o.id}
            className={`w-48 shrink-0 p-2 rounded-lg border flex flex-col justify-between ${
              isSel ? 'bg-amber-500/15 border-amber-500/60' : 'bg-slate-800/70 border-slate-600/40'
            }`}
          >
            <button type="button" onClick={() => onSelectObject(o.id)} className="text-left cursor-pointer">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: o.color }} />
                <span className="text-xs font-bold text-slate-100 truncate flex-1">{o.name}</span>
                {o.isMainVehicle && (
                  <span className="px-1 py-0.5 rounded bg-emerald-500/25 text-emerald-300 text-[8px] font-bold">
                    UTAMA
                  </span>
                )}
                {o.isSecondaryVehicle && (
                  <span className="px-1 py-0.5 rounded bg-sky-500/25 text-sky-300 text-[8px] font-bold">
                    KE-2
                  </span>
                )}
              </div>
              <div className="text-[10px] font-mono-num text-slate-400 mt-0.5">
                {o.category} · {Math.round(o.position.x)}, {Math.round(o.position.z)}
              </div>
            </button>
            {onSetVehicleRole && o.interaction === 'character' && (
              <div className="grid grid-cols-2 gap-1 pt-1">
                <button
                  type="button"
                  onClick={() => onSetVehicleRole(o.id, 'primary')}
                  className={`py-0.5 rounded text-[9px] font-bold cursor-pointer border ${
                    o.isMainVehicle
                      ? 'bg-emerald-500/30 border-emerald-400 text-emerald-200'
                      : 'bg-slate-900/70 border-slate-600/40 text-slate-300 hover:bg-emerald-500/15'
                  }`}
                >
                  Utama
                </button>
                <button
                  type="button"
                  onClick={() => onSetVehicleRole(o.id, 'secondary')}
                  className={`py-0.5 rounded text-[9px] font-bold cursor-pointer border ${
                    o.isSecondaryVehicle
                      ? 'bg-sky-500/30 border-sky-400 text-sky-200'
                      : 'bg-slate-900/70 border-slate-600/40 text-slate-300 hover:bg-sky-500/15'
                  }`}
                >
                  Ke-2
                </button>
              </div>
            )}
            <div className="flex items-center justify-between gap-1 pt-1 border-t border-slate-600/30">
              <button type="button" onClick={() => onFocusObject(o.id)} title="Fokus Kamera" className="p-1 rounded hover:bg-slate-700 text-slate-300 cursor-pointer">
                <Focus className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => onToggleObjVisible(o.id)} title={o.visible ? 'Sembunyikan' : 'Tampilkan'} className="p-1 rounded hover:bg-slate-700 text-slate-300 cursor-pointer">
                {o.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-slate-500" />}
              </button>
              <button type="button" onClick={() => onDuplicateObj(o.id)} title="Duplikat" className="p-1 rounded hover:bg-slate-700 text-slate-300 cursor-pointer">
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => onDeleteObj(o.id)} title="Hapus" className="p-1 rounded hover:bg-red-500/20 text-slate-300 hover:text-red-300 cursor-pointer">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
