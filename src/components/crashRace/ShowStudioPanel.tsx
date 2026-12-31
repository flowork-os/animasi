import { useState } from 'react';
import type { EscapeChaserKind } from '../../sim/escapeRun/index.ts';
import type { TugClashStyle, TugMatchFormat } from '../../sim/tugOfWar/index.ts';
import type { DominoPattern } from '../../sim/dominoChain/index.ts';
import { CrashRacePanel } from './CrashRacePanel.tsx';
import { EscapeRunPanel } from './EscapeRunPanel.tsx';
import { TugOfWarPanel } from './TugOfWarPanel.tsx';
import { DominoChainPanel } from './DominoChainPanel.tsx';

export type ShowStudioTab = 'crash_race' | 'escape_run' | 'tug_of_war' | 'domino_chain';

interface ShowStudioPanelProps {
  crashRaceActive: boolean;
  crashRaceHeroAssetId: string;
  crashRaceMapId: string;
  crashRaceAspect: '16:9' | '9:16';
  crashRaceLang: 'id' | 'en';
  onCrashRaceHero: (assetId: string) => void;
  onCrashRaceMap: (mapId: string) => void;
  onCrashRaceAspect: (aspect: '16:9' | '9:16') => void;
  onCrashRaceLang: (lang: 'id' | 'en') => void;
  onStartCrashRace: () => void;
  onStopCrashRace: () => void;
  escapeRunActive?: boolean;
  escapeRunHeroAssetId?: string;
  escapeRunMapId?: string;
  escapeRunChaserKind?: EscapeChaserKind | 'random';
  escapeRunAspect?: '16:9' | '9:16';
  escapeRunLang?: 'id' | 'en';
  escapeRunAutoLoop?: boolean;
  onEscapeRunHero?: (assetId: string) => void;
  onEscapeRunMap?: (mapId: string) => void;
  onEscapeRunChaser?: (kind: EscapeChaserKind | 'random') => void;
  onEscapeRunAspect?: (aspect: '16:9' | '9:16') => void;
  onEscapeRunLang?: (lang: 'id' | 'en') => void;
  onToggleEscapeRunAutoLoop?: () => void;
  onStartEscapeRun?: () => void;
  onStopEscapeRun?: () => void;
  tugOfWarActive?: boolean;
  tugOfWarHeroAssetId?: string;
  tugOfWarRivalAssetId?: string;
  tugOfWarMapId?: string;
  tugOfWarFormat?: TugMatchFormat;
  tugOfWarClashStyle?: TugClashStyle;
  tugOfWarAspect?: '16:9' | '9:16';
  tugOfWarLang?: 'id' | 'en';
  tugOfWarAutoLoop?: boolean;
  onTugOfWarHero?: (assetId: string) => void;
  onTugOfWarRival?: (assetId: string) => void;
  onTugOfWarMap?: (mapId: string) => void;
  onTugOfWarFormat?: (format: TugMatchFormat) => void;
  onTugOfWarClashStyle?: (style: TugClashStyle) => void;
  onTugOfWarAspect?: (aspect: '16:9' | '9:16') => void;
  onTugOfWarLang?: (lang: 'id' | 'en') => void;
  onToggleTugOfWarAutoLoop?: () => void;
  onStartTugOfWar?: () => void;
  onStopTugOfWar?: () => void;
  dominoChainActive?: boolean;
  dominoChainHeroAssetId?: string;
  dominoChainPattern?: DominoPattern | 'random';
  dominoChainCount?: number;
  dominoChainMapId?: string;
  dominoChainAspect?: '16:9' | '9:16';
  dominoChainLang?: 'id' | 'en';
  dominoChainAutoLoop?: boolean;
  onDominoChainHero?: (assetId: string) => void;
  onDominoChainPattern?: (pattern: DominoPattern | 'random') => void;
  onDominoChainCount?: (count: number) => void;
  onDominoChainMap?: (mapId: string) => void;
  onDominoChainAspect?: (aspect: '16:9' | '9:16') => void;
  onDominoChainLang?: (lang: 'id' | 'en') => void;
  onToggleDominoChainAutoLoop?: () => void;
  onStartDominoChain?: () => void;
  onStopDominoChain?: () => void;
}

const SHOW_TAB_KEY = 'flow_show_studio_tab';

export function ShowStudioPanel(p: ShowStudioPanelProps) {
  const [tab, setTab] = useState<ShowStudioTab>(() => {
    if (p.dominoChainActive) return 'domino_chain';
    if (p.tugOfWarActive) return 'tug_of_war';
    if (p.escapeRunActive) return 'escape_run';
    if (p.crashRaceActive) return 'crash_race';
    try {
      const saved = window.sessionStorage.getItem(SHOW_TAB_KEY);
      if (saved === 'domino_chain' || saved === 'tug_of_war' || saved === 'escape_run' || saved === 'crash_race') return saved;
    } catch {
      // ignore storage errors
    }
    return 'crash_race';
  });

  const selectTab = (next: ShowStudioTab) => {
    setTab(next);
    try {
      window.sessionStorage.setItem(SHOW_TAB_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-900/90 p-1 border border-slate-700/60" role="tablist" aria-label="Pilih Show Mode">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'crash_race'}
          onClick={() => selectTab('crash_race')}
          className={`rounded-md py-1.5 text-[10px] font-extrabold transition cursor-pointer leading-tight ${
            tab === 'crash_race' ? 'bg-orange-500 text-slate-950 shadow' : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          Crash Race
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'escape_run'}
          onClick={() => selectTab('escape_run')}
          className={`rounded-md py-1.5 text-[10px] font-extrabold transition cursor-pointer leading-tight ${
            tab === 'escape_run' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          Escape Run
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'tug_of_war'}
          onClick={() => selectTab('tug_of_war')}
          className={`rounded-md py-1.5 text-[10px] font-extrabold transition cursor-pointer leading-tight ${
            tab === 'tug_of_war' ? 'bg-sky-500 text-slate-950 shadow' : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          Tarik Tambang
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'domino_chain'}
          onClick={() => selectTab('domino_chain')}
          className={`rounded-md py-1.5 text-[10px] font-extrabold transition cursor-pointer leading-tight ${
            tab === 'domino_chain' ? 'bg-pink-500 text-slate-950 shadow' : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          Domino
        </button>
      </div>

      {tab === 'crash_race' ? (
        <CrashRacePanel
          active={p.crashRaceActive}
          heroAssetId={p.crashRaceHeroAssetId}
          mapId={p.crashRaceMapId}
          aspect={p.crashRaceAspect}
          lang={p.crashRaceLang}
          onChangeHero={p.onCrashRaceHero}
          onChangeMap={p.onCrashRaceMap}
          onChangeAspect={p.onCrashRaceAspect}
          onChangeLang={p.onCrashRaceLang}
          onStart={p.onStartCrashRace}
          onStop={p.onStopCrashRace}
        />
      ) : tab === 'escape_run' ? (
        p.onEscapeRunHero &&
        p.onEscapeRunMap &&
        p.onEscapeRunChaser &&
        p.onEscapeRunAspect &&
        p.onEscapeRunLang &&
        p.onStartEscapeRun &&
        p.onStopEscapeRun && (
          <EscapeRunPanel
            active={Boolean(p.escapeRunActive)}
            heroAssetId={p.escapeRunHeroAssetId ?? 'supercar_svj'}
            mapId={p.escapeRunMapId ?? 'mega_ramp'}
            chaserKind={p.escapeRunChaserKind ?? 'random'}
            aspect={p.escapeRunAspect ?? '16:9'}
            lang={p.escapeRunLang ?? 'id'}
            autoLoop={p.escapeRunAutoLoop ?? true}
            onChangeHero={p.onEscapeRunHero}
            onChangeMap={p.onEscapeRunMap}
            onChangeChaser={p.onEscapeRunChaser}
            onChangeAspect={p.onEscapeRunAspect}
            onChangeLang={p.onEscapeRunLang}
            onToggleAutoLoop={p.onToggleEscapeRunAutoLoop ?? (() => {})}
            onStart={p.onStartEscapeRun}
            onStop={p.onStopEscapeRun}
          />
        )
      ) : tab === 'tug_of_war' ? (
        p.onTugOfWarHero &&
        p.onTugOfWarRival &&
        p.onTugOfWarMap &&
        p.onTugOfWarFormat &&
        p.onTugOfWarClashStyle &&
        p.onTugOfWarAspect &&
        p.onTugOfWarLang &&
        p.onStartTugOfWar &&
        p.onStopTugOfWar && (
          <TugOfWarPanel
            active={Boolean(p.tugOfWarActive)}
            heroAssetId={p.tugOfWarHeroAssetId ?? 'monster_truck'}
            rivalAssetId={p.tugOfWarRivalAssetId ?? 'tank_abrams'}
            mapId={p.tugOfWarMapId ?? 'mega_ramp'}
            format={p.tugOfWarFormat ?? 'tournament'}
            clashStyle={p.tugOfWarClashStyle ?? 'tug'}
            aspect={p.tugOfWarAspect ?? '16:9'}
            lang={p.tugOfWarLang ?? 'id'}
            autoLoop={p.tugOfWarAutoLoop ?? true}
            onChangeHero={p.onTugOfWarHero}
            onChangeRival={p.onTugOfWarRival}
            onChangeMap={p.onTugOfWarMap}
            onChangeFormat={p.onTugOfWarFormat}
            onChangeClashStyle={p.onTugOfWarClashStyle}
            onChangeAspect={p.onTugOfWarAspect}
            onChangeLang={p.onTugOfWarLang}
            onToggleAutoLoop={p.onToggleTugOfWarAutoLoop ?? (() => {})}
            onStart={p.onStartTugOfWar}
            onStop={p.onStopTugOfWar}
          />
        )
      ) : (
        p.onDominoChainHero &&
        p.onDominoChainPattern &&
        p.onDominoChainCount &&
        p.onDominoChainMap &&
        p.onDominoChainAspect &&
        p.onDominoChainLang &&
        p.onStartDominoChain &&
        p.onStopDominoChain && (
          <DominoChainPanel
            active={Boolean(p.dominoChainActive)}
            heroAssetId={p.dominoChainHeroAssetId ?? 'supercar_svj'}
            pattern={p.dominoChainPattern ?? 'curve_s'}
            dominoCount={p.dominoChainCount ?? 64}
            mapId={p.dominoChainMapId ?? 'mega_ramp'}
            aspect={p.dominoChainAspect ?? '16:9'}
            lang={p.dominoChainLang ?? 'id'}
            autoLoop={p.dominoChainAutoLoop ?? true}
            onChangeHero={p.onDominoChainHero}
            onChangePattern={p.onDominoChainPattern}
            onChangeCount={p.onDominoChainCount}
            onChangeMap={p.onDominoChainMap}
            onChangeAspect={p.onDominoChainAspect}
            onChangeLang={p.onDominoChainLang}
            onToggleAutoLoop={p.onToggleDominoChainAutoLoop ?? (() => {})}
            onStart={p.onStartDominoChain}
            onStop={p.onStopDominoChain}
          />
        )
      )}
    </div>
  );
}
