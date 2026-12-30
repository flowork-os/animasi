import { Music2, X } from 'lucide-react';
import type { AudioSettings, EngineSoundClass, MusicTrackItem } from '../../sim/types.ts';
import { AUDIO_PRESETS } from '../../sim/edu.ts';
import { AudioSfxAndMixer, type SfxTestKind } from './AudioSfxAndMixer.tsx';
import { AudioPlaylistSection } from './AudioPlaylistSection.tsx';

interface AudioMusicPanelProps {
  settings: AudioSettings;
  tracks: MusicTrackItem[];
  activeIdx: number;
  playing: boolean;
  onUpdate: (patch: Partial<AudioSettings>) => void;
  onAddTracks: (files: FileList) => void;
  onRescanFolder?: () => void;
  rescanningFolder?: boolean;
  onRemoveTrack: (idx: number) => void;
  onSelectTrack: (idx: number) => void;
  onTogglePlay: () => void;
  onNextTrack: () => void;
  onPrevTrack: () => void;
  onTestSfx?: (kind: SfxTestKind) => void;
  sfxStats?: { totalFiles: number; folderCount: number };
  onRescanSfx?: () => void;
  rescanningSfx?: boolean;
  onClose: () => void;
}

export function AudioMusicPanel(props: AudioMusicPanelProps) {
  const { settings, onUpdate, onClose } = props;
  return (
    <div className="fixed top-16 right-3 z-35 w-80 max-h-[calc(100vh-110px)] overflow-y-auto studio-scroll rounded-xl bg-[#0d131c]/95 border border-slate-500/35 shadow-2xl p-3 space-y-2.5 pointer-events-auto">
      <div className="flex items-center justify-between border-b border-slate-700/60 pb-1.5">
        <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
          <Music2 className="w-3.5 h-3.5" /> Audio &amp; Playlist Musik
        </span>
        <button type="button" onClick={onClose} className="p-0.5 text-slate-400 hover:text-white cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="space-y-1">
        <span className="text-[10px] uppercase tracking-wider text-slate-400">Preset Audio per Konten</span>
        <div className="grid grid-cols-3 gap-1">
          {AUDIO_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              title={preset.description}
              onClick={() => onUpdate(preset.patch)}
              className="py-1.5 px-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/28 border border-emerald-400/35 text-[10px] font-bold text-emerald-200 cursor-pointer leading-tight text-center transition-colors"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1">
        <span className="text-[10px] uppercase tracking-wider text-slate-400">Karakter Suara Mesin</span>
        <select
          value={settings.engineClass}
          onChange={(e) => onUpdate({ engineClass: e.target.value as EngineSoundClass })}
          className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-600/40 text-xs text-slate-100"
        >
          <option value="sedan">Sedan / Sport</option>
          <option value="truck">Truk / Bus Diesel</option>
          <option value="tractor">Traktor Pertanian</option>
          <option value="aircraft">Pesawat Propeller/Jet</option>
          <option value="heli">Helikopter</option>
        </select>
      </div>

      <AudioSfxAndMixer
        settings={settings}
        onUpdate={onUpdate}
        onTestSfx={props.onTestSfx}
        sfxStats={props.sfxStats}
        onRescanSfx={props.onRescanSfx}
        rescanningSfx={props.rescanningSfx}
      />

      <div className="space-y-1.5">
        <span className="text-[10px] uppercase tracking-wider text-slate-400">Detail Suara Game</span>
        {(
          [
            ['engineVolume', 'Mesin'],
            ['sfxVolume', 'Efek & Klakson'],
            ['ambientVolume', 'Suasana Angin'],
          ] as [keyof AudioSettings, string][]
        ).map(([k, label]) => (
          <label key={k} className="block text-[11px] text-slate-300">
            <div className="flex justify-between">
              <span>{label}</span>
              <span className="font-mono-num">{Math.round((settings[k] as number) * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings[k] as number}
              onChange={(e) => onUpdate({ [k]: Number(e.target.value) })}
              className="w-full studio-range"
            />
          </label>
        ))}
      </div>

      <div className="space-y-1.5 pt-1 border-t border-slate-700/60 text-[11px] text-slate-300">
        <label className="flex items-center justify-between cursor-pointer">
          <span>Auto-putar saat rekam (Short &amp; YT)</span>
          <input
            type="checkbox"
            checked={settings.autoPlayMusicOnRecord !== false}
            onChange={(e) => onUpdate({ autoPlayMusicOnRecord: e.target.checked })}
            className="accent-amber-500"
          />
        </label>
        <label className="flex items-center justify-between gap-2 cursor-pointer" title="Matikan fallback TTS browser agar rekaman Shorts/YT tidak ada jeda ducking kosong">
          <span>Rekam Aman (No-TTS)</span>
          <input
            type="checkbox"
            checked={Boolean(settings.safeRecordNoTts)}
            onChange={(e) => onUpdate({ safeRecordNoTts: e.target.checked })}
            className="accent-emerald-500"
          />
        </label>
        <label className="flex items-center justify-between cursor-pointer">
          <span>Auto-Ducking (pelan saat ada suara)</span>
          <input
            type="checkbox"
            checked={settings.autoDucking}
            onChange={(e) => onUpdate({ autoDucking: e.target.checked })}
            className="accent-amber-500"
          />
        </label>
        <label className="flex items-center justify-between cursor-pointer">
          <span>Tampilkan Judul Lagu di Mode Live</span>
          <input
            type="checkbox"
            checked={settings.showNowPlaying}
            onChange={(e) => onUpdate({ showNowPlaying: e.target.checked })}
            className="accent-amber-500"
          />
        </label>
        <label className="flex items-center justify-between cursor-pointer">
          <span>Loop Otomatis (1 Lagu / Semua)</span>
          <input
            type="checkbox"
            checked={settings.loopMusic}
            onChange={(e) => onUpdate({ loopMusic: e.target.checked })}
            className="accent-amber-500"
          />
        </label>
        <label className="block">
          <div className="flex justify-between">
            <span>Crossfade antar lagu</span>
            <span className="font-mono-num text-amber-300">{settings.crossfadeSec} dtk</span>
          </div>
          <input
            type="range"
            min={0}
            max={4}
            step={0.5}
            value={settings.crossfadeSec}
            onChange={(e) => onUpdate({ crossfadeSec: Number(e.target.value) })}
            className="w-full studio-range"
          />
        </label>
      </div>

      <AudioPlaylistSection
        settings={settings}
        tracks={props.tracks}
        activeIdx={props.activeIdx}
        playing={props.playing}
        onUpdate={onUpdate}
        onAddTracks={props.onAddTracks}
        onRescanFolder={props.onRescanFolder}
        rescanningFolder={props.rescanningFolder}
        onRemoveTrack={props.onRemoveTrack}
        onSelectTrack={props.onSelectTrack}
        onTogglePlay={props.onTogglePlay}
        onNextTrack={props.onNextTrack}
        onPrevTrack={props.onPrevTrack}
      />
    </div>
  );
}
