import { useMemo } from 'react';
import { Flame, GraduationCap, Play, Repeat, Square } from 'lucide-react';
import { MAP_IDS, MAP_MANIFESTS } from '../../maps/registry.generated.ts';
import type { CrashEduCategory, CrashRaceVariant } from '../../sim/crashRace/index.ts';
import { listVideoGenActorOptions } from '../../engine/videoGen/actorHelper.ts';

interface CrashRacePanelProps {
  active: boolean;
  heroAssetId: string;
  mapId: string;
  aspect: '16:9' | '9:16';
  lang: 'id' | 'en';
  variant?: CrashRaceVariant;
  eduCategory?: CrashEduCategory;
  autoLoop?: boolean;
  onChangeHero: (assetId: string) => void;
  onChangeMap: (mapId: string) => void;
  onChangeAspect: (aspect: '16:9' | '9:16') => void;
  onChangeLang: (lang: 'id' | 'en') => void;
  onChangeVariant?: (variant: CrashRaceVariant) => void;
  onChangeEduCategory?: (category: CrashEduCategory) => void;
  onToggleAutoLoop?: () => void;
  onStart: () => void;
  onStop: () => void;
}

const SELECT_CLS = 'w-full rounded bg-slate-900 border border-slate-600/60 px-2 py-1.5 text-[11px] text-slate-100 focus:outline-none focus:border-orange-400';

export function CrashRacePanel({
  active,
  heroAssetId,
  mapId,
  aspect,
  lang,
  variant = 'stunt',
  eduCategory = 'mixed',
  autoLoop = true,
  onChangeHero,
  onChangeMap,
  onChangeAspect,
  onChangeLang,
  onChangeVariant,
  onChangeEduCategory,
  onToggleAutoLoop,
  onStart,
  onStop,
}: CrashRacePanelProps) {
  const vehicles = useMemo(() => {
    const all = listVideoGenActorOptions();
    return all.filter((a) => a.group === 'vehicle' || a.group === 'aircraft');
  }, []);
  const isEdu = variant === 'edu';

  return (
    <div className="space-y-2">
      {onChangeVariant && (
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-900/90 p-1 border border-slate-700/60" role="radiogroup" aria-label="Pilih Varian Crash Race">
          <button
            type="button"
            onClick={() => onChangeVariant('stunt')}
            aria-pressed={!isEdu}
            className={`rounded-md py-1 text-[10px] font-extrabold cursor-pointer transition ${
              !isEdu ? 'bg-orange-500 text-slate-950 shadow' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            Stunt Biasa
          </button>
          <button
            type="button"
            onClick={() => onChangeVariant('edu')}
            aria-pressed={isEdu}
            className={`rounded-md py-1 text-[10px] font-extrabold cursor-pointer transition inline-flex items-center justify-center gap-1 ${
              isEdu ? 'bg-cyan-400 text-slate-950 shadow' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <GraduationCap className="h-3 w-3" />
            <span>Edukasi!</span>
          </button>
        </div>
      )}

      {isEdu && onChangeEduCategory && (
        <label className="block space-y-1">
          <span className="text-[10px] font-bold text-cyan-300">Materi Tebak Gerbang</span>
          <select
            aria-label="Materi Tebak Gerbang"
            value={eduCategory}
            onChange={(e) => onChangeEduCategory(e.target.value as CrashEduCategory)}
            className={SELECT_CLS}
          >
            <option value="mixed">Campuran (Angka, Warna, Huruf, Bentuk)</option>
            <option value="number">Angka (1–20)</option>
            <option value="letter">Huruf (A–Z)</option>
            <option value="color">Warna (Terowongan Cat)</option>
            <option value="shape">Bentuk 3D (10 Bentuk)</option>
          </select>
        </label>
      )}

      <label className="block space-y-1">
        <span className="text-[10px] font-bold text-slate-300">Kendaraan Jagoan</span>
        <select value={heroAssetId} onChange={(e) => onChangeHero(e.target.value)} className={SELECT_CLS}>
          <option value="random">Acak (Random)</option>
          {vehicles.map((v) => (
            <option key={v.assetId} value={v.assetId}>{v.name}</option>
          ))}
        </select>
      </label>

      <label className="block space-y-1">
        <span className="text-[10px] font-bold text-slate-300">Peta Lintasan</span>
        <select value={mapId} onChange={(e) => onChangeMap(e.target.value)} className={SELECT_CLS}>
          <option value="random">Acak (Random Map)</option>
          {MAP_IDS.map((id) => (
            <option key={id} value={id}>{MAP_MANIFESTS[id]?.name ?? id}</option>
          ))}
        </select>
      </label>

      <div className="grid grid-cols-2 gap-1.5">
        <select value={aspect} onChange={(e) => onChangeAspect(e.target.value as '16:9' | '9:16')} className={SELECT_CLS}>
          <option value="16:9">16:9 Desktop</option>
          <option value="9:16">9:16 Shorts</option>
        </select>
        <select value={lang} onChange={(e) => onChangeLang(e.target.value as 'id' | 'en')} className={SELECT_CLS}>
          <option value="id">Indonesia</option>
          <option value="en">English</option>
        </select>
      </div>

      {onToggleAutoLoop && (
        <button
          type="button"
          onClick={onToggleAutoLoop}
          aria-pressed={autoLoop}
          className={`w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer transition ${
            autoLoop
              ? 'border-emerald-400/70 bg-emerald-600/20 text-emerald-300'
              : 'border-slate-600/60 bg-slate-900/80 text-slate-400'
          }`}
        >
          <Repeat className="w-3.5 h-3.5" />
          <span>{autoLoop ? 'Auto-Loop: Acak Map Baru' : 'Sekali Jalan'}</span>
        </button>
      )}

      {active ? (
        <button
          type="button"
          onClick={onStop}
          className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold cursor-pointer transition-colors shadow"
        >
          <Square className="w-3.5 h-3.5 fill-current" />
          <span>{isEdu ? 'Stop Crash Edukasi' : 'Stop Crash Race'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={onStart}
          className={`w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-slate-950 text-xs font-extrabold cursor-pointer transition-colors shadow ${
            isEdu ? 'bg-cyan-400 hover:bg-cyan-300' : 'bg-orange-500 hover:bg-orange-400'
          }`}
        >
          {isEdu ? <GraduationCap className="w-3.5 h-3.5" /> : <Flame className="w-3.5 h-3.5" />}
          <span>{isEdu ? 'Mulai Crash Edukasi' : 'Mulai Crash Race'}</span>
          <Play className="w-3 h-3 fill-current" />
        </button>
      )}

      <p className="text-[10px] text-slate-400 leading-snug">
        {isEdu
          ? '3 pembalap menebak gerbang Angka, Huruf, Warna, atau Bentuk! Yang benar dapat Turbo Boost; yang salah menghantam tong & terbalik slow-mo. Dilengkapi kartu tebak Like/Subscribe/Komen, gapura iklan tengah, suara Neural TTS, dan CTA akhir.'
          : '3 pembalap ngebut di lintasan penuh rintangan: lompatan ramp, terbalik slow-mo, api/asap, ban lepas, gapura iklan tengah, dan truk pemadam penyelamat.'}
      </p>
    </div>
  );
}
