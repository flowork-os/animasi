import { useState } from 'react';
import { Box, Map as MapIcon, Sparkles, X } from 'lucide-react';
import type { EngineSoundClass, InteractionMode, ObjectCategory, PluggableManifest } from '../sim/types.ts';
import { ImportObjectFields } from './importWizard/ImportObjectFields.tsx';
import { ImportMapFields } from './importWizard/ImportMapFields.tsx';

export interface ImportWizardResult {
  kind: 'object' | 'map';
  name: string;
  category: ObjectCategory;
  interaction: InteractionMode;
  forwardYawDeg: number;
  targetSize: number;
  maxSpeed: number;
  soundClass: EngineSoundClass;
  color: string;
  eduColorName: string;
  eduLabelEn: string;
  waterLevel: number | null;
  skyHorizon: string;
}

interface ImportWizardModalProps {
  file: File;
  defaultKind: 'object' | 'map';
  defaultCategory: ObjectCategory;
  manifest: PluggableManifest | null;
  busy: boolean;
  errorText: string | null;
  onConfirm: (result: ImportWizardResult) => void;
  onClose: () => void;
}

function defaultInteractionForCategory(cat: ObjectCategory): InteractionMode {
  if (cat === 'kendaraan' || cat === 'tractor') return 'vehicle';
  if (cat === 'pesawat') return 'aircraft';
  if (cat === 'karakter') return 'character';
  if (cat === 'animal') return 'animal';
  return 'static';
}

export function ImportWizardModal({
  file, defaultKind, defaultCategory, manifest, busy, errorText, onConfirm, onClose,
}: ImportWizardModalProps) {
  const baseName = manifest?.name || file.name.replace(/\.(glb|gltf|obj|fbx|zip)$/i, '');
  const initialKind = manifest?.manifestType ?? defaultKind;
  const initialCat = manifest?.category ?? defaultCategory;

  const [kind, setKind] = useState<'object' | 'map'>(initialKind);
  const [name, setName] = useState(baseName);
  const [category, setCategory] = useState<ObjectCategory>(initialCat);
  const [interaction, setInteraction] = useState<InteractionMode>(manifest?.interaction ?? defaultInteractionForCategory(initialCat));
  const [forwardYawDeg, setForwardYawDeg] = useState<number>(manifest?.forwardYawDeg ?? 0);
  const [targetSize, setTargetSize] = useState<number>(manifest?.targetSize ?? (initialKind === 'map' ? 180 : initialCat === 'karakter' ? 2.4 : 6.2));
  const [maxSpeed, setMaxSpeed] = useState<number>(manifest?.maxSpeed ?? (initialCat === 'pesawat' ? 38 : initialCat === 'karakter' ? 7 : 18));
  const [soundClass, setSoundClass] = useState<EngineSoundClass>(manifest?.soundClass ?? (initialCat === 'pesawat' ? 'aircraft' : initialCat === 'tractor' ? 'tractor' : 'truck'));
  const [color, setColor] = useState(manifest?.color ?? '#f59e0b');
  const [eduColorName, setEduColorName] = useState(manifest?.eduColorName ?? '');
  const [eduLabelEn, setEduLabelEn] = useState(manifest?.eduLabelEn ?? '');
  const [useWater, setUseWater] = useState(manifest?.waterLevel !== null && manifest?.waterLevel !== undefined);
  const [waterLevel, setWaterLevel] = useState<number>(manifest?.waterLevel ?? -0.5);
  const [skyHorizon, setSkyHorizon] = useState(manifest?.skyHorizon ?? '#9ec9ea');

  const handleKindChange = (next: 'object' | 'map') => {
    setKind(next);
    if (next === 'map' && targetSize < 40) setTargetSize(180);
    if (next === 'object' && targetSize > 30) setTargetSize(category === 'karakter' ? 2.4 : 6.2);
  };

  const handleCategoryChange = (next: ObjectCategory) => {
    setCategory(next);
    setInteraction(defaultInteractionForCategory(next));
    if (kind !== 'object') return;
    if (next === 'karakter') { setTargetSize(2.4); setMaxSpeed(7); }
    else if (next === 'animal') { setTargetSize(2.2); setMaxSpeed(5); }
    else if (next === 'pesawat') { setTargetSize(9.5); setMaxSpeed(38); setSoundClass('aircraft'); }
    else if (next === 'tractor') { setTargetSize(5.5); setMaxSpeed(12); setSoundClass('tractor'); }
    else { setTargetSize(6.2); setMaxSpeed(18); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 pointer-events-auto">
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto studio-scroll rounded-xl bg-[#0f1622] border border-slate-500/40 shadow-2xl p-4 space-y-3">
        <div className="flex items-start justify-between gap-2 border-b border-slate-700/60 pb-2">
          <div>
            <h2 className="text-sm font-bold text-slate-100">Wizard Impor Aset Pluggable</h2>
            <p className="text-[11px] font-mono-num text-slate-400 truncate max-w-[360px]">
              {file.name} · {(file.size / 1024 / 1024).toFixed(2)} MB
            </p>
          </div>
          <button type="button" disabled={busy} onClick={onClose} aria-label="Tutup Wizard Impor" className="p-1 text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {manifest && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-[11px] text-emerald-200">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>Manifest <strong>{manifest.manifestType === 'map' ? 'map.json' : 'object.json'}</strong> terdeteksi — pengaturan diisi otomatis.</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => handleKindChange('object')} className={`flex items-center justify-center gap-2 py-2 rounded-lg border text-xs font-bold cursor-pointer ${kind === 'object' ? 'bg-amber-500/20 border-amber-400 text-amber-200' : 'bg-slate-900 border-slate-700 text-slate-300'}`}>
            <Box className="w-4 h-4" /> Object 3D (Kendaraan / Stickman)
          </button>
          <button type="button" onClick={() => handleKindChange('map')} className={`flex items-center justify-center gap-2 py-2 rounded-lg border text-xs font-bold cursor-pointer ${kind === 'map' ? 'bg-sky-500/20 border-sky-400 text-sky-200' : 'bg-slate-900 border-slate-700 text-slate-300'}`}>
            <MapIcon className="w-4 h-4" /> Map / Arena 3D
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <label className="block text-[11px] text-slate-300 space-y-1">
            <span>Nama (Label Indonesia)</span>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-600/50 text-xs text-slate-100 focus:outline-none focus:border-amber-500" />
          </label>
          <label className="block text-[11px] text-slate-300 space-y-1">
            <span>Label Inggris (Edukasi Opsional)</span>
            <input type="text" value={eduLabelEn} onChange={(e) => setEduLabelEn(e.target.value)} placeholder={kind === 'map' ? 'Misal: Sunny Village' : 'Misal: Red Dump Truck'} className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-600/50 text-xs text-slate-100 focus:outline-none focus:border-amber-500" />
          </label>
        </div>

        {kind === 'object' ? (
          <ImportObjectFields
            category={category} interaction={interaction} forwardYawDeg={forwardYawDeg} targetSize={targetSize}
            maxSpeed={maxSpeed} soundClass={soundClass} eduColorName={eduColorName} color={color}
            onCategoryChange={handleCategoryChange} onInteractionChange={setInteraction} onForwardYawChange={setForwardYawDeg}
            onTargetSizeChange={setTargetSize} onMaxSpeedChange={setMaxSpeed} onSoundClassChange={setSoundClass}
            onEduColorNameChange={setEduColorName} onColorChange={setColor}
          />
        ) : (
          <ImportMapFields
            targetSize={targetSize} forwardYawDeg={forwardYawDeg} skyHorizon={skyHorizon} useWater={useWater} waterLevel={waterLevel}
            onTargetSizeChange={setTargetSize} onForwardYawChange={setForwardYawDeg} onSkyHorizonChange={setSkyHorizon}
            onUseWaterChange={setUseWater} onWaterLevelChange={setWaterLevel}
          />
        )}

        {errorText && <div className="px-3 py-2 rounded-lg bg-red-500/15 border border-red-400/50 text-xs text-red-200">{errorText}</div>}

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-700/60">
          <button type="button" disabled={busy} onClick={onClose} className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer">Batal</button>
          <button
            type="button"
            disabled={busy || !name.trim()}
            onClick={() => onConfirm({ kind, name: name.trim(), category, interaction, forwardYawDeg, targetSize, maxSpeed, soundClass, color, eduColorName: eduColorName.trim(), eduLabelEn: eduLabelEn.trim(), waterLevel: kind === 'map' && useWater ? waterLevel : null, skyHorizon })}
            className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-xs font-bold text-slate-950 cursor-pointer"
          >
            {busy ? 'Menyimpan ke Library...' : 'Simpan & Gunakan'}
          </button>
        </div>
      </div>
    </div>
  );
}
