import { Layers, Play, Square } from 'lucide-react';
import { MAP_IDS, MAP_MANIFESTS } from '../../maps/registry.generated.ts';
import { DOMINO_HERO_CHOICES, DOMINO_PATTERNS, type DominoPattern } from '../../sim/dominoChain/index.ts';

interface DominoChainPanelProps {
  active: boolean;
  heroAssetId: string;
  pattern: DominoPattern | 'random';
  dominoCount: number;
  mapId: string;
  aspect: '16:9' | '9:16';
  lang: 'id' | 'en';
  autoLoop: boolean;
  onChangeHero: (id: string) => void;
  onChangePattern: (p: DominoPattern | 'random') => void;
  onChangeCount: (n: number) => void;
  onChangeMap: (id: string) => void;
  onChangeAspect: (a: '16:9' | '9:16') => void;
  onChangeLang: (l: 'id' | 'en') => void;
  onToggleAutoLoop: () => void;
  onStart: () => void;
  onStop: () => void;
}

const SELECT_CLS = 'w-full rounded bg-slate-900 border border-slate-600/60 px-2 py-1.5 text-[11px] text-slate-100 focus:outline-none focus:border-pink-400';

export function DominoChainPanel(p: DominoChainPanelProps) {
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-1.5">
        <select value={p.pattern} onChange={(e) => p.onChangePattern(e.target.value as DominoPattern | 'random')} className={SELECT_CLS} aria-label="Pola Domino">
          <option value="random">Pola Acak</option>
          {DOMINO_PATTERNS.map((pt) => (
            <option key={pt.id} value={pt.id}>{pt.labelId}</option>
          ))}
        </select>
        <select value={String(p.dominoCount)} onChange={(e) => p.onChangeCount(Number(e.target.value))} className={SELECT_CLS} aria-label="Jumlah Domino">
          <option value="48">48 Blok</option>
          <option value="64">64 Blok</option>
          <option value="80">80 Blok</option>
        </select>
      </div>

      <label className="block space-y-1">
        <span className="text-[10px] font-bold text-slate-300">Kendaraan Pemicu</span>
        <select value={p.heroAssetId} onChange={(e) => p.onChangeHero(e.target.value)} className={SELECT_CLS}>
          <option value="random">Acak (Random)</option>
          {DOMINO_HERO_CHOICES.map((h) => (
            <option key={h.assetId} value={h.assetId}>{h.label}</option>
          ))}
        </select>
      </label>

      <label className="block space-y-1">
        <span className="text-[10px] font-bold text-slate-300">Peta Arena</span>
        <select value={p.mapId} onChange={(e) => p.onChangeMap(e.target.value)} className={SELECT_CLS}>
          <option value="random">Acak (Random Map)</option>
          {MAP_IDS.map((id) => (
            <option key={id} value={id}>{MAP_MANIFESTS[id]?.name ?? id}</option>
          ))}
        </select>
      </label>

      <div className="grid grid-cols-2 gap-1.5">
        <select value={p.aspect} onChange={(e) => p.onChangeAspect(e.target.value as '16:9' | '9:16')} className={SELECT_CLS}>
          <option value="16:9">16:9 Desktop</option>
          <option value="9:16">9:16 Shorts</option>
        </select>
        <select value={p.lang} onChange={(e) => p.onChangeLang(e.target.value as 'id' | 'en')} className={SELECT_CLS}>
          <option value="id">Indonesia</option>
          <option value="en">English</option>
        </select>
      </div>

      <label className="flex items-center justify-between gap-2 rounded-lg border border-slate-700/60 bg-slate-900/70 px-2.5 py-1.5 cursor-pointer">
        <span className="text-[10px] font-bold text-slate-200">Auto-Loop (Map Random)</span>
        <input
          type="checkbox"
          checked={p.autoLoop}
          onChange={p.onToggleAutoLoop}
          className="h-3.5 w-3.5 accent-pink-500 cursor-pointer"
        />
      </label>

      {p.active ? (
        <button
          type="button"
          onClick={p.onStop}
          className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold cursor-pointer transition-colors shadow"
        >
          <Square className="w-3.5 h-3.5 fill-current" />
          <span>Stop Domino</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={p.onStart}
          className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-pink-500 hover:bg-pink-400 text-slate-950 text-xs font-extrabold cursor-pointer transition-colors shadow"
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Mulai Domino</span>
          <Play className="w-3 h-3 fill-current" />
        </button>
      )}

      <p className="text-[10px] text-slate-400 leading-snug">
        Barisan 48–80 domino pelangi raksasa (Kurva S / Spiral / Zig-Zag) yang memicu reaksi berantai ASMR dan ledakan barel klimaks. Mendukung Auto-Loop map random &amp; export MP4.
      </p>
    </div>
  );
}
