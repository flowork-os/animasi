import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Music, Play, Plus, Trash2, X } from 'lucide-react';
import {
  deleteCustomQuizItem,
  getCachedCustomQuizItems,
  getCustomQuizAudioUrl,
  getCustomQuizImageUrl,
  saveCustomQuizItem,
  subscribeCustomQuizStore,
} from '../engine/customQuizStore.ts';
import type { CustomQuizItemMeta, CustomQuizTarget } from '../sim/customQuiz/index.ts';

interface CustomQuizModalProps {
  open: boolean;
  defaultTarget?: CustomQuizTarget;
  onClose: () => void;
}

export function CustomQuizModal({ open, defaultTarget = 'both', onClose }: CustomQuizModalProps) {
  const [items, setItems] = useState<CustomQuizItemMeta[]>(() => getCachedCustomQuizItems());
  const [label, setLabel] = useState('');
  const [hint, setHint] = useState('');
  const [soundCue, setSoundCue] = useState('');
  const [target, setTarget] = useState<CustomQuizTarget>(defaultTarget);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => subscribeCustomQuizStore(() => setItems(getCachedCustomQuizItems())), []);
  useEffect(() => { setTarget(defaultTarget); }, [defaultTarget, open]);

  if (!open) return null;

  const handleSave = async () => {
    if (!label.trim()) return;
    setSaving(true);
    try {
      await saveCustomQuizItem({
        label,
        hint,
        soundCue: soundCue || undefined,
        target,
        imageBlob: imageFile,
        audioBlob: audioFile,
        imageName: imageFile?.name,
        audioName: audioFile?.name,
      });
      setLabel('');
      setHint('');
      setSoundCue('');
      setImageFile(null);
      setAudioFile(null);
    } finally {
      setSaving(false);
    }
  };

  const handlePreviewAudio = (itemId: string) => {
    const url = getCustomQuizAudioUrl(itemId);
    if (!url) return;
    try {
      previewAudioRef.current?.pause();
      const audio = new Audio(url);
      previewAudioRef.current = audio;
      void audio.play();
    } catch {
      // ignore autoplay block
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm">
      <div className="flex max-h-[88vh] w-full max-w-lg flex-col rounded-2xl border border-amber-400/40 bg-[#0d131c] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-700/60 px-4 py-3">
          <div>
            <h3 className="text-sm font-extrabold text-amber-200">Bank Soal Kustom (Suara &amp; Bayangan)</h3>
            <p className="text-[11px] text-slate-400">
              Tambah nama aktor, tokoh, kendaraan, gambar (PNG transparan = siluet otomatis), dan suara sendiri.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 overflow-y-auto p-4 studio-scroll">
          <div className="space-y-2 rounded-xl border border-slate-700/70 bg-slate-900/70 p-3">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="text-[10px] font-bold text-slate-300">Jawaban *</span>
                <input
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="cth. Iko Uwais / Supra MK4"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-400"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[10px] font-bold text-slate-300">Petunjuk (opsional)</span>
                <input
                  value={hint}
                  onChange={(e) => setHint(e.target.value)}
                  placeholder="cth. Aktor laga Indonesia"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-400"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-sky-400/50 bg-sky-500/10 px-2 py-2 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/20">
                <ImagePlus className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{imageFile ? imageFile.name : 'Upload Gambar'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
                />
              </label>
              <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-emerald-400/50 bg-emerald-500/10 px-2 py-2 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/20">
                <Music className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{audioFile ? audioFile.name : 'Upload Suara'}</span>
                <input
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => setAudioFile(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                {([['both', 'Keduanya'], ['sound', 'Suara'], ['shadow', 'Bayangan']] as const).map(([id, text]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTarget(id)}
                    className={`rounded-md border px-2 py-1 text-[10px] font-bold transition ${
                      target === id
                        ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                        : 'border-slate-700 bg-slate-800/70 text-slate-400'
                    }`}
                  >
                    {text}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={saving || !label.trim()}
                onClick={handleSave}
                className="flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-extrabold text-slate-950 transition hover:bg-amber-400 disabled:opacity-45"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{saving ? 'Menyimpan...' : 'Simpan Soal'}</span>
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-bold text-slate-300">Soal Tersimpan ({items.length})</div>
            {items.length === 0 ? (
              <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3 text-center text-[11px] text-slate-500">
                Belum ada soal kustom. Tambahkan di atas agar bisa dipakai di Tebak Suara &amp; Tebak Bayangan.
              </div>
            ) : (
              <div className="space-y-1.5">
                {items.map((item) => {
                  const thumbUrl = item.hasImage ? getCustomQuizImageUrl(item.id) : null;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-700/60 bg-slate-900/65 px-2.5 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        {thumbUrl ? (
                          <img src={thumbUrl} alt={item.label} className="h-9 w-9 shrink-0 rounded-lg bg-slate-800 object-cover" />
                        ) : (
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-xs font-black text-amber-300">?</div>
                        )}
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-white">{item.label}</div>
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 font-semibold text-amber-300">
                              {item.target === 'both' ? 'Suara+Bayangan' : item.target === 'sound' ? 'Suara' : 'Bayangan'}
                            </span>
                            {item.hasAudio && <span className="text-emerald-300">Audio ✓</span>}
                            {item.hasImage && <span className="text-sky-300">Gambar ✓</span>}
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {item.hasAudio && (
                          <button
                            type="button"
                            onClick={() => handlePreviewAudio(item.id)}
                            aria-label="Putar Audio"
                            className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 p-1.5 text-emerald-300 hover:bg-emerald-500/25"
                          >
                            <Play className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void deleteCustomQuizItem(item.id)}
                          aria-label="Hapus Soal"
                          className="rounded-lg border border-rose-500/40 bg-rose-500/15 p-1.5 text-rose-300 hover:bg-rose-500/25"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
