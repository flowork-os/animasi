import { Film, Music, Palette, Sparkles, Upload } from 'lucide-react';
import {
  VCLIP_ACTIONS,
  VCLIP_CAMERAS,
  VCLIP_COLOR_GRADES,
  VCLIP_MAPS,
  VCLIP_MOOD_LIST,
  VCLIP_WEATHERS,
  type VClipCastMode,
  type VClipLyricPosition,
  type VClipMoodPresetId,
  type VClipProjectConfig,
  type VClipSegment,
} from '../../sim/vclip/index.ts';
import type { VideoGenFps, VideoGenResolution } from '../../sim/videoGen/index.ts';
import type { BuiltInMusicTrack } from '../../engine/vclip/index.ts';

export type VClipDockTab = 'audio' | 'cast' | 'storyboard' | 'lyrics';

interface VClipDockTabsProps {
  tab: VClipDockTab;
  onChangeTab: (tab: VClipDockTab) => void;
  config: VClipProjectConfig;
  rawLyrics: string;
  builtInTracks: BuiltInMusicTrack[];
  activeTrackName: string;
  isDecoding: boolean;
  activeSegmentIndex: number;
  chorusStartSec: number;
  chorusEndSec: number;
  exportClipMode: 'full' | 'chorus_shorts';
  exportResolution: VideoGenResolution;
  exportFps: VideoGenFps;
  useDiskStream: boolean;
  supportsStream: boolean;
  onUploadAudio: (file: File) => void;
  onSelectBuiltInTrack: (track: BuiltInMusicTrack) => void;
  onUpdateConfig: (patch: Partial<VClipProjectConfig>) => void;
  onSelectMood: (moodId: VClipMoodPresetId) => void;
  onSelectCast: (cast: VClipCastMode) => void;
  onUpdateSegment: (segmentId: string, patch: Partial<VClipSegment>) => void;
  onSeekToSegment: (seg: VClipSegment) => void;
  onChangeRawLyrics: (text: string) => void;
  onImportLyricFile: (file: File) => void;
  onChangeExportClipMode: (mode: 'full' | 'chorus_shorts') => void;
  onChangeExportResolution: (res: VideoGenResolution) => void;
  onChangeExportFps: (fps: VideoGenFps) => void;
  onToggleDiskStream: () => void;
  onStartExport: () => void;
  exporting: boolean;
}

const GIRL_OUTFITS = ['#c9a68b', '#9e3f4e', '#4b6b8a', '#2d3748', '#d9d4ce'];
const BOY_OUTFITS = ['#2d3748', '#473d36', '#1f3a4d', '#3e4c3f', '#6b7280'];
const CAR_COLORS = ['#374151', '#9f3b32', '#1e293b', '#cbd5e1', '#1f4e5f'];

function fmtSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function VClipDockTabs(p: VClipDockTabsProps) {
  const activeSeg = p.config.segments[Math.min(p.config.segments.length - 1, Math.max(0, p.activeSegmentIndex))];
  const tabs: { id: VClipDockTab; label: string; icon: typeof Music }[] = [
    { id: 'audio', label: 'Lagu & Mood', icon: Music },
    { id: 'cast', label: 'Cast & Aksi', icon: Sparkles },
    { id: 'storyboard', label: 'Storyboard', icon: Film },
    { id: 'lyrics', label: 'Lirik & Export', icon: Palette },
  ];

  return (
    <div className="bg-[#10141c] border-t border-white/10">
      <div className="flex items-center gap-1 px-4 border-b border-white/10 overflow-x-auto">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = p.tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => p.onChangeTab(t.id)}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                active
                  ? 'border-amber-500 text-amber-300'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
        <div className="ml-auto text-[11px] font-mono-num text-slate-400 whitespace-nowrap pl-4 hidden sm:block">
          {p.config.bpm} BPM · Chorus {fmtSec(p.chorusStartSec)}–{fmtSec(p.chorusEndSec)}
        </div>
      </div>

      <div className="p-3.5 max-h-[210px] overflow-y-auto">
        {p.tab === 'audio' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-5 space-y-2.5">
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{p.isDecoding ? 'Membaca…' : 'Upload Lagu'}</span>
                  <input
                    type="file"
                    accept="audio/*,.mp3,.wav,.m4a"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) p.onUploadAudio(f);
                      e.currentTarget.value = '';
                    }}
                  />
                </label>
                <span className="text-xs text-slate-300 truncate">{p.activeTrackName || 'Mode Simulasi Beat'}</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={p.config.title}
                  onChange={(e) => p.onUpdateConfig({ title: e.target.value })}
                  placeholder="Judul Lagu"
                  className="px-2.5 py-1.5 rounded-md bg-white/5 border border-white/10 text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-amber-500/60"
                />
                <input
                  type="text"
                  value={p.config.artist}
                  onChange={(e) => p.onUpdateConfig({ artist: e.target.value })}
                  placeholder="Nama Artis / Channel"
                  className="px-2.5 py-1.5 rounded-md bg-white/5 border border-white/10 text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-amber-500/60"
                />
              </div>

              {p.builtInTracks.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {p.builtInTracks.slice(0, 4).map((tr) => (
                    <button
                      key={tr.id}
                      type="button"
                      onClick={() => p.onSelectBuiltInTrack(tr)}
                      className="px-2 py-1 rounded bg-white/5 hover:bg-white/12 border border-white/10 text-[11px] text-slate-300 whitespace-nowrap cursor-pointer"
                    >
                      {tr.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2">
              {VCLIP_MOOD_LIST.map((m) => {
                const selected = p.config.moodId === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => p.onSelectMood(m.id)}
                    className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-amber-500/12 border-amber-400/60'
                        : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.07]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: m.swatchHex }} />
                      <span className="text-xs font-semibold text-slate-100 truncate">{m.label}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-snug line-clamp-2">{m.subtitle}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {p.tab === 'cast' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Pemeran Utama</div>
              <div className="grid grid-cols-3 gap-1.5">
                {([
                  ['girl', 'Cewek'],
                  ['boy', 'Cowok'],
                  ['duo', 'Duo'],
                ] as const).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => p.onSelectCast(id)}
                    className={`py-1.5 rounded-md text-xs font-medium border cursor-pointer ${
                      p.config.cast === id
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="text-[11px] text-slate-400 pt-1">Warna Mobil</div>
              <div className="flex items-center gap-2">
                {CAR_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => p.onUpdateConfig({ carColor: hex })}
                    aria-label={`Warna mobil ${hex}`}
                    className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                      p.config.carColor === hex ? 'border-amber-400 scale-110' : 'border-white/20'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Outfit Cewek</div>
              <div className="flex items-center gap-2">
                {GIRL_OUTFITS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => p.onUpdateConfig({ girlStyle: { ...p.config.girlStyle, outfitColor: hex } })}
                    className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                      p.config.girlStyle.outfitColor === hex ? 'border-amber-400 scale-110' : 'border-white/20'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400 pt-1">Outfit Cowok</div>
              <div className="flex items-center gap-2">
                {BOY_OUTFITS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => p.onUpdateConfig({ boyStyle: { ...p.config.boyStyle, outfitColor: hex } })}
                    className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                      p.config.boyStyle.outfitColor === hex ? 'border-amber-400 scale-110' : 'border-white/20'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Uji Aksi ({activeSeg?.label ?? 'Shot'})
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {VCLIP_ACTIONS.filter((a) => !a.duoOnly || p.config.cast === 'duo').slice(0, 8).map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => activeSeg && p.onUpdateSegment(activeSeg.id, { action: a.id })}
                    className={`px-2 py-1 rounded text-[11px] text-left truncate border cursor-pointer ${
                      activeSeg?.action === a.id
                        ? 'bg-amber-500/20 text-amber-200 border-amber-400/50'
                        : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {p.tab === 'storyboard' && (
          <div className="space-y-3">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {p.config.segments.map((seg, idx) => {
                const active = idx === p.activeSegmentIndex;
                return (
                  <button
                    key={seg.id}
                    type="button"
                    onClick={() => p.onSeekToSegment(seg)}
                    className={`shrink-0 w-36 text-left p-2 rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-500/15 border-amber-400/70'
                        : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.07]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-100">
                      <span className="truncate">{seg.label}</span>
                      <span className="font-mono-num text-slate-400">{fmtSec(seg.startSec)}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 truncate mt-0.5">
                      {VCLIP_ACTIONS.find((a) => a.id === seg.action)?.label ?? seg.action}
                    </div>
                  </button>
                );
              })}
            </div>

            {activeSeg && (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                <select
                  aria-label="Map adegan"
                  value={activeSeg.mapId}
                  onChange={(e) => p.onUpdateSegment(activeSeg.id, { mapId: e.target.value as VClipSegment['mapId'] })}
                  className="px-2 py-1.5 rounded-md bg-[#181e2a] border border-white/15 text-xs text-slate-100"
                >
                  {VCLIP_MAPS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                </select>
                <select
                  aria-label="Aksi adegan"
                  value={activeSeg.action}
                  onChange={(e) => p.onUpdateSegment(activeSeg.id, { action: e.target.value as VClipSegment['action'] })}
                  className="px-2 py-1.5 rounded-md bg-[#181e2a] border border-white/15 text-xs text-slate-100"
                >
                  {VCLIP_ACTIONS.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
                </select>
                <select
                  aria-label="Cuaca adegan"
                  value={activeSeg.weather}
                  onChange={(e) => p.onUpdateSegment(activeSeg.id, { weather: e.target.value as VClipSegment['weather'] })}
                  className="px-2 py-1.5 rounded-md bg-[#181e2a] border border-white/15 text-xs text-slate-100"
                >
                  {VCLIP_WEATHERS.map((w) => <option key={w.id} value={w.id}>{w.label}</option>)}
                </select>
                <select
                  aria-label="Color grading adegan"
                  value={activeSeg.colorGrade}
                  onChange={(e) => p.onUpdateSegment(activeSeg.id, { colorGrade: e.target.value as VClipSegment['colorGrade'] })}
                  className="px-2 py-1.5 rounded-md bg-[#181e2a] border border-white/15 text-xs text-slate-100"
                >
                  {VCLIP_COLOR_GRADES.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
                </select>
                <select
                  aria-label="Kamera adegan"
                  value={activeSeg.camera}
                  onChange={(e) => p.onUpdateSegment(activeSeg.id, { camera: e.target.value as VClipSegment['camera'] })}
                  className="px-2 py-1.5 rounded-md bg-[#181e2a] border border-white/15 text-xs text-slate-100"
                >
                  {VCLIP_CAMERAS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                </select>
              </div>
            )}
          </div>
        )}

        {p.tab === 'lyrics' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-6 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Lirik (.LRC / .SRT / Teks)
                </span>
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Posisi lirik"
                    value={p.config.lyricPosition}
                    onChange={(e) => p.onUpdateConfig({ lyricPosition: e.target.value as VClipLyricPosition })}
                    className="px-2 py-1 rounded bg-[#181e2a] border border-white/15 text-[11px] text-slate-100"
                  >
                    <option value="bottom_center">Bawah Tengah</option>
                    <option value="left_editorial">Editorial Kiri</option>
                    <option value="center_lyric_video">Tengah Fokus</option>
                  </select>
                  <label className="px-2 py-1 rounded bg-white/10 hover:bg-white/15 text-[11px] text-slate-200 cursor-pointer whitespace-nowrap">
                    Impor File
                    <input
                      type="file"
                      accept=".lrc,.srt,.txt"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) p.onImportLyricFile(f);
                        e.currentTarget.value = '';
                      }}
                    />
                  </label>
                </div>
              </div>
              <textarea
                rows={4}
                value={p.rawLyrics}
                onChange={(e) => p.onChangeRawLyrics(e.target.value)}
                placeholder="Tempel lirik di sini atau impor file .LRC/.SRT…"
                className="w-full rounded-md bg-white/5 border border-white/10 px-2.5 py-2 text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-amber-500/60 resize-none"
              />
            </div>

            <div className="lg:col-span-6 space-y-2.5">
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Export MP4 Sinematik</div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => p.onChangeExportClipMode('full')}
                  className={`p-2 rounded-lg border text-left text-xs cursor-pointer ${
                    p.exportClipMode === 'full'
                      ? 'bg-amber-500/15 border-amber-400/60 text-amber-200'
                      : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                >
                  <div className="font-semibold">Full MV 16:9</div>
                  <div className="text-[10px] text-slate-400 font-mono-num">{fmtSec(p.config.durationSec)} penuh</div>
                </button>
                <button
                  type="button"
                  onClick={() => p.onChangeExportClipMode('chorus_shorts')}
                  className={`p-2 rounded-lg border text-left text-xs cursor-pointer ${
                    p.exportClipMode === 'chorus_shorts'
                      ? 'bg-amber-500/15 border-amber-400/60 text-amber-200'
                      : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                >
                  <div className="font-semibold">Auto-Clip Chorus 9:16</div>
                  <div className="text-[10px] text-slate-400 font-mono-num">
                    {fmtSec(p.chorusStartSec)}–{fmtSec(p.chorusEndSec)} Shorts
                  </div>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Resolusi export"
                  value={p.exportResolution}
                  onChange={(e) => p.onChangeExportResolution(e.target.value as VideoGenResolution)}
                  className="px-2.5 py-1.5 rounded-md bg-[#181e2a] border border-white/15 text-xs text-slate-100"
                >
                  <option value="720p">720p HD</option>
                  <option value="1080p">1080p Full HD</option>
                  <option value="2k">2K QHD</option>
                  <option value="4k">4K UHD</option>
                  <option value="8k">8K UHD</option>
                </select>
                <select
                  aria-label="FPS export"
                  value={p.exportFps}
                  onChange={(e) => p.onChangeExportFps(Number(e.target.value) as VideoGenFps)}
                  className="px-2.5 py-1.5 rounded-md bg-[#181e2a] border border-white/15 text-xs text-slate-100"
                >
                  <option value={30}>30 FPS</option>
                  <option value={60}>60 FPS</option>
                </select>
                <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={p.config.showTitleCard}
                    onChange={(e) => p.onUpdateConfig({ showTitleCard: e.target.checked })}
                    className="accent-amber-500"
                  />
                  <span>Kartu Judul 5d</span>
                </label>
                {p.supportsStream && (
                  <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={p.useDiskStream}
                      onChange={p.onToggleDiskStream}
                      className="accent-amber-500"
                    />
                    <span>Stream Disk</span>
                  </label>
                )}
              </div>

              <button
                type="button"
                disabled={p.exporting}
                onClick={p.onStartExport}
                className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs cursor-pointer"
              >
                {p.exporting
                  ? 'Sedang Merender Video…'
                  : p.exportClipMode === 'chorus_shorts'
                    ? 'Render Shorts Chorus 9:16 MP4'
                    : `Render Full MV ${p.exportResolution.toUpperCase()} MP4`}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
