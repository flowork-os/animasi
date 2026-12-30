import { useState, type ReactNode } from 'react';
import { BookmarkPlus, Play, ShieldCheck, Shuffle, Sparkles, Square, Trash2 } from 'lucide-react';
import type { SpellingSettings, WordPlaylist } from '../../sim/types.ts';
import { filterKidsSafeWords } from '../../sim/edu.ts';

export function SpellingWordForm({
  spelling,
  playlists,
  onUpdate,
  onStartSpelling,
  onStopSpelling,
  onSavePlaylist,
  onDeletePlaylist,
  renderVoiceToggle,
}: {
  spelling: SpellingSettings;
  playlists: WordPlaylist[];
  onUpdate: (patch: Partial<SpellingSettings>) => void;
  onStartSpelling: () => void;
  onStopSpelling: () => void;
  onSavePlaylist: (name: string, rawInput: string) => void;
  onDeletePlaylist: (id: string) => void;
  renderVoiceToggle: () => ReactNode;
}) {
  const [savingList, setSavingList] = useState(false);
  const [listName, setListName] = useState('');
  const filtered = filterKidsSafeWords(spelling.rawInput);
  const words = filtered.words;

  return (
    <>
      <div className="flex items-center justify-between pt-1">
        <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-sky-300">
          <Sparkles className="w-3 h-3" /> Mode Eja Kata
        </span>
        {renderVoiceToggle()}
      </div>

      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">
            Playlist Kata
          </span>
          <button
            type="button"
            onClick={() => setSavingList((v) => !v)}
            title="Simpan daftar kata saat ini sebagai playlist"
            className="flex items-center gap-0.5 text-[9px] font-bold text-emerald-300 hover:text-emerald-200 cursor-pointer"
          >
            <BookmarkPlus className="w-3 h-3" /> Simpan
          </button>
        </div>
        <div className="flex flex-wrap gap-1">
          {playlists.map((pl) => {
            const isSelected = spelling.rawInput.trim().toUpperCase() === pl.rawInput.toUpperCase();
            return (
              <div key={pl.id} className="flex items-center">
                <button
                  type="button"
                  onClick={() => onUpdate({ rawInput: pl.rawInput, wordIndex: 0 })}
                  className={`px-1.5 py-0.5 text-[9px] font-bold border cursor-pointer transition-colors ${
                    pl.builtIn ? 'rounded' : 'rounded-l'
                  } ${
                    isSelected
                      ? 'bg-sky-500/30 border-sky-400 text-sky-100'
                      : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {pl.name}
                </button>
                {!pl.builtIn && (
                  <button
                    type="button"
                    onClick={() => onDeletePlaylist(pl.id)}
                    aria-label={`Hapus playlist ${pl.name}`}
                    className="px-1 py-0.5 rounded-r border border-l-0 border-slate-700 bg-slate-900 hover:bg-rose-500/25 text-slate-400 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {savingList && (
          <div className="flex items-center gap-1 pt-0.5">
            <input
              type="text"
              value={listName}
              maxLength={18}
              onChange={(e) => setListName(e.target.value)}
              placeholder="Nama playlist..."
              className="flex-1 min-w-0 px-1.5 py-1 rounded bg-slate-950 border border-emerald-500/40 text-[10px] text-slate-100"
            />
            <button
              type="button"
              disabled={!listName.trim() || words.length === 0}
              onClick={() => {
                onSavePlaylist(listName.trim(), filtered.safeRaw);
                setListName('');
                setSavingList(false);
              }}
              className="px-2 py-1 rounded bg-emerald-500 text-slate-950 text-[10px] font-bold disabled:opacity-40 cursor-pointer"
            >
              OK
            </button>
          </div>
        )}
      </div>

      <div className="space-y-1">
        <input
          type="text"
          value={spelling.rawInput}
          onChange={(e) => onUpdate({ rawInput: e.target.value })}
          placeholder="ARKA,CAVA,SHANON,BUDI"
          aria-label="Daftar kata atau nama dipisah koma"
          className="w-full px-2 py-1.5 rounded bg-slate-900 border border-slate-600/50 text-[11px] font-bold uppercase tracking-wide text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
        />
        {filtered.blocked.length > 0 && (
          <div className="flex items-center gap-1 text-[9px] font-semibold text-amber-300 bg-amber-500/12 border border-amber-400/30 rounded px-1.5 py-0.5">
            <ShieldCheck className="w-3 h-3 shrink-0" />
            <span className="truncate">Filter Anak aktif: {filtered.blocked.join(', ')} dilewati</span>
          </div>
        )}
      </div>

      {words.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {words.slice(0, 6).map((w, idx) => (
            <span
              key={`${w}-${idx}`}
              className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase border ${
                spelling.active && idx === spelling.wordIndex % words.length
                  ? 'bg-amber-400 text-slate-950 border-white'
                  : 'bg-slate-800/80 text-slate-300 border-slate-700'
              }`}
            >
              {w}
            </span>
          ))}
          {words.length > 6 && <span className="text-[9px] text-slate-400 self-center">+{words.length - 6}</span>}
        </div>
      )}

      <div className="space-y-1">
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-slate-400">Jarak Waktu / Huruf</span>
          <span className="font-mono-num font-bold text-sky-300">{spelling.secondsPerLetter} dtk</span>
        </div>
        <input
          type="range" min={3} max={8} step={0.5}
          value={spelling.secondsPerLetter}
          onChange={(e) => onUpdate({ secondsPerLetter: Number(e.target.value) })}
          className="w-full studio-range"
          aria-label="Detik per huruf"
        />
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={words.length === 0 && !spelling.active}
          onClick={spelling.active ? onStopSpelling : onStartSpelling}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded text-[11px] font-bold cursor-pointer transition-colors disabled:opacity-40 ${
            spelling.active
              ? 'bg-rose-500 hover:bg-rose-400 text-white'
              : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
          }`}
        >
          {spelling.active ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
          <span>{spelling.active ? 'Stop Eja Kata' : 'Mulai Eja Kata'}</span>
        </button>
        <button
          type="button"
          disabled={words.length === 0}
          onClick={() => onUpdate({ rerollSeed: (spelling.rerollSeed ?? 0) + 1 })}
          title="Acak ulang jalur & bentuk tikungan"
          aria-label="Acak jalur baru"
          className="px-2 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-amber-300 cursor-pointer disabled:opacity-40 transition-colors"
        >
          <Shuffle className="w-3.5 h-3.5" />
        </button>
      </div>
    </>
  );
}
