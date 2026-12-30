import { useState } from 'react';
import { ChevronDown, ChevronUp, Crosshair, MapPin, Play, Plus, Shuffle, Square, Swords } from 'lucide-react';
import {
  BATTLE_ZONES,
  DEFAULT_HERO_USERNAME,
  type BattleCameraPreset,
  type BattleMode,
  type BattleZoneId,
} from '../sim/battle.ts';
import { BATTLE_MODES, CAMERA_PRESETS, type BattleControlsProps } from './battlePanel/types.ts';
import { BattleAdvancedToggles } from './battlePanel/BattleAdvancedToggles.tsx';
import { BattleRecordControls } from './battlePanel/BattleRecordControls.tsx';
import {
  BattleMiniControls,
  BattleTopHud,
  HitMarkerOverlay,
  SniperScopeOverlay,
} from './battlePanel/BattleOverlays.tsx';

export { BattleRecordControls, BattleMiniControls, SniperScopeOverlay, HitMarkerOverlay, BattleTopHud };

export function BattleControls({
  isMainRoblox,
  canBattleHero = false,
  battle,
  rivalCountInScene,
  monsterCountInScene = 0,
  gankCountInScene = 0,
  onUpdate,
  onStartBattle,
  onStopBattle,
  onUseRobloxHero: _onUseRobloxHero,
  onUseNinjaHero: _onUseNinjaHero,
  onSpawnRival,
  onSpawnMonster,
  onSpawnGank,
  onShuffleZone,
  onOneClickShort,
  onStartBatchShorts,
  onStopBatchShorts,
  batchStatus,
  recordResolution = '1080p',
  onChangeRecordResolution,
  recordAspect,
  onChangeRecordAspect,
  onOpenAudioPanel,
  lockedControlMode,
  hideCameraStrip = false,
}: BattleControlsProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const activeCam: BattleCameraPreset = battle.cameraPreset ?? 'wide';
  const activeMode: BattleMode = battle.battleMode ?? 'ffa';
  const battleReady = isMainRoblox || canBattleHero;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-rose-300">
          <Swords className="w-3 h-3" /> Mode Tempur
          <span className="ml-1 px-1 py-0.2 rounded bg-amber-500/20 border border-amber-400/45 text-[8px] font-black text-amber-200">
            30×
          </span>
        </span>
        {battleReady && (
          <span className="text-[9px] font-mono-num font-bold text-slate-300">
            {rivalCountInScene}R · {monsterCountInScene}M · {gankCountInScene}G
          </span>
        )}
      </div>

      {!battleReady ? (
        <div className="rounded-md bg-slate-900/75 border border-slate-700/60 p-2">
          <p className="text-[10px] leading-snug text-slate-400">
            Pilih <span className="text-emerald-200 font-semibold">Karakter Utama</span> dari menu <span className="text-slate-200 font-semibold">Pilih Karakter</span> di atas untuk mulai Mode Tempur. Dekati kendaraan mana saja lalu tekan <span className="text-amber-300 font-semibold">[F]</span> untuk naik.
          </p>
        </div>
      ) : (
        <div className="space-y-1.5">
          {!hideCameraStrip && (
            <div className="flex items-center gap-1">
              <div className="relative flex-1 min-w-0">
                <MapPin className="w-2.5 h-2.5 text-emerald-300 absolute left-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  aria-label="Zona Arena Tempur"
                  value={battle.arenaZone ?? 'random'}
                  onChange={(e) => {
                    const nextZone = e.target.value as BattleZoneId;
                    onUpdate({ arenaZone: nextZone });
                    if (battle.active && onShuffleZone) onShuffleZone(nextZone);
                  }}
                  className="w-full pl-5 pr-1.5 py-1 rounded bg-slate-900/90 border border-emerald-500/40 text-[9.5px] font-bold text-emerald-100 focus:outline-none focus:border-emerald-400 cursor-pointer"
                >
                  <option value="random">Acak Zona (Anti-Duplikat YT)</option>
                  {BATTLE_ZONES.map((z) => (
                    <option key={z.id} value={z.id}>{z.label}</option>
                  ))}
                </select>
              </div>
              {onShuffleZone && (
                <button
                  type="button"
                  title="Pindah ke pojok / samping / tengah map lain"
                  onClick={() => onShuffleZone('random')}
                  className="shrink-0 flex items-center gap-1 px-1.5 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-[9px] font-bold text-emerald-100 cursor-pointer"
                >
                  <Shuffle className="w-2.5 h-2.5" /><span>Acak</span>
                </button>
              )}
            </div>
          )}

          <div className="flex items-center gap-1">
            <div className="relative flex-1 min-w-0">
              <span className="absolute left-1.5 top-1/2 -translate-y-1/2 text-[9px] font-black text-sky-400 pointer-events-none">@</span>
              <input
                type="text"
                maxLength={16}
                aria-label="Username Hero"
                placeholder={DEFAULT_HERO_USERNAME}
                value={battle.heroUsername ?? ''}
                onChange={(e) => onUpdate({ heroUsername: e.target.value.slice(0, 16) })}
                className="w-full pl-4 pr-1.5 py-1 rounded bg-slate-900/90 border border-sky-500/35 text-[9.5px] font-bold text-sky-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
              />
            </div>
            <label
              className="shrink-0 flex items-center gap-1 px-1.5 py-1 rounded bg-slate-900/80 border border-slate-600/45 text-[8.5px] font-bold text-slate-200 cursor-pointer"
              title="Tampilkan bar HP, KO & username di atas layar dan rekaman"
            >
              <input
                type="checkbox"
                checked={battle.showBattleHud !== false}
                onChange={(e) => onUpdate({ showBattleHud: e.target.checked })}
                className="accent-sky-400 w-2.5 h-2.5 cursor-pointer"
              />
              <span>HUD</span>
            </label>
          </div>

          <div className="grid grid-cols-3 gap-1">
            {BATTLE_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                title={m.title}
                onClick={() => onUpdate({ battleMode: m.id })}
                className={`py-1 rounded text-[9px] font-bold cursor-pointer transition-colors border ${
                  activeMode === m.id
                    ? 'bg-amber-500/30 border-amber-400/75 text-amber-100'
                    : 'bg-slate-900/80 border-slate-700/60 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="w-full flex items-center justify-between px-2 py-1 rounded bg-slate-900/80 hover:bg-slate-800 border border-slate-700/60 text-[9.5px] font-bold text-slate-300 cursor-pointer transition-colors"
          >
            <span>Opsi Lanjutan (Arena, Efek &amp; Target)</span>
            {showAdvanced ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>

          {showAdvanced && <BattleAdvancedToggles battle={battle} onUpdate={onUpdate} />}

          <div className="space-y-1">
            <label
              className={`flex items-center justify-between py-1 px-2 rounded border text-[10px] font-bold cursor-pointer transition-colors ${
                battle.sniperMode
                  ? 'bg-sky-500/20 border-sky-400/60 text-sky-100'
                  : 'bg-slate-900/80 border-slate-700/60 text-slate-200 hover:border-sky-500/40'
              }`}
              title="Aktifkan senjata Sniper Taktis jarak jauh & bidikan reticle"
            >
              <span className="flex items-center gap-1.5">
                <Crosshair className="w-3 h-3 text-sky-300" /><span>Mode Sniper</span>
              </span>
              <input
                type="checkbox"
                checked={Boolean(battle.sniperMode)}
                onChange={(e) =>
                  onUpdate({
                    sniperMode: e.target.checked,
                    cameraPreset: e.target.checked ? 'sniper' : activeCam === 'sniper' ? 'wide' : activeCam,
                  })
                }
                className="accent-sky-400 w-3.5 h-3.5 cursor-pointer"
              />
            </label>
            {!hideCameraStrip && (
              <div className="grid grid-cols-4 gap-1">
                {CAMERA_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    title={p.title}
                    onClick={() => onUpdate({ cameraPreset: p.id, ...(p.id === 'sniper' ? { sniperMode: true } : {}) })}
                    className={`py-1 rounded text-[9px] font-bold cursor-pointer transition-colors border ${
                      activeCam === p.id
                        ? 'bg-sky-500/30 border-sky-400/70 text-sky-100'
                        : 'bg-slate-900/80 border-slate-700/60 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-1">
            <button type="button" onClick={onSpawnRival} title="Tambah 1 Rival Roblox di sekitar zona" className="flex items-center justify-center gap-0.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-rose-500/35 text-[9px] font-bold text-rose-200 cursor-pointer"><Plus className="w-2.5 h-2.5" /><span>Rival</span></button>
            {onSpawnMonster && <button type="button" onClick={onSpawnMonster} title="Tambah 1 Monster Raksasa di sekitar zona" className="flex items-center justify-center gap-0.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-orange-500/35 text-[9px] font-bold text-orange-200 cursor-pointer"><Plus className="w-2.5 h-2.5" /><span>Monster</span></button>}
            {onSpawnGank && <button type="button" onClick={onSpawnGank} title="Tambah 1 Motor Gank di sekitar zona" className="flex items-center justify-center gap-0.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-amber-500/35 text-[9px] font-bold text-amber-200 cursor-pointer"><Plus className="w-2.5 h-2.5" /><span>Gank</span></button>}
          </div>

          {lockedControlMode === undefined ? (
            <div className="space-y-1">
              <div className="grid grid-cols-2 gap-1">
                <button type="button" aria-pressed={!battle.manualControl} title="Mode Auto untuk konten YouTube: AI menggerakkan & menembak hero otomatis" onClick={() => onUpdate({ manualControl: false })} className={`py-1 rounded text-[9.5px] font-bold border cursor-pointer transition-colors ${!battle.manualControl ? 'bg-amber-500 text-slate-950 border-amber-300' : 'bg-slate-900/85 text-slate-300 border-slate-700/60 hover:bg-slate-800'}`}>Auto (YT)</button>
                <button type="button" aria-pressed={Boolean(battle.manualControl)} title="Mode Manual: main sendiri pakai WASD/Panah, Space lompat/terbang, E tembak" onClick={() => onUpdate({ manualControl: true, cameraPreset: activeCam === 'sniper' ? 'sniper' : 'follow' })} className={`py-1 rounded text-[9.5px] font-bold border cursor-pointer transition-colors ${battle.manualControl ? 'bg-emerald-500 text-slate-950 border-emerald-300' : 'bg-slate-900/85 text-slate-300 border-slate-700/60 hover:bg-slate-800'}`}>Manual (Main)</button>
              </div>
              {battle.manualControl && <p className="text-[9px] text-emerald-200/90 text-center leading-tight">WASD/Panah gerak · Space lompat/terbang · E tembak · R repair</p>}
            </div>
          ) : lockedControlMode === 'manual' ? (
            <p className="text-[9px] text-emerald-200/90 bg-emerald-500/10 border border-emerald-500/30 rounded px-2 py-1 text-center leading-tight">Manual · WASD/Panah gerak · Space lompat · [E] tembak · [F] naik</p>
          ) : (
            <p className="text-[9px] text-amber-200/90 bg-amber-500/10 border border-amber-500/30 rounded px-2 py-1 text-center leading-tight">Automatic · AI menggerakkan &amp; menembak hero otomatis</p>
          )}

          <button type="button" onClick={battle.active ? onStopBattle : onStartBattle} className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded text-[11px] font-bold cursor-pointer transition-colors bg-rose-500 hover:bg-rose-400 text-white">
            {battle.active ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
            <span>{battle.active ? 'Stop Tempur' : 'Mulai Tempur'}</span>
          </button>

          <BattleRecordControls
            battle={battle} onUpdate={onUpdate} onOneClickShort={onOneClickShort}
            onStartBatchShorts={onStartBatchShorts} onStopBatchShorts={onStopBatchShorts}
            batchStatus={batchStatus} recordResolution={recordResolution}
            onChangeRecordResolution={onChangeRecordResolution} recordAspect={recordAspect}
            onChangeRecordAspect={onChangeRecordAspect} onOpenAudioPanel={onOpenAudioPanel}
          />
        </div>
      )}
    </div>
  );
}
