import { HelpCircle, Play, Route, Shapes, Square, Trophy } from 'lucide-react';
import type { QuizState, SceneObject, SpellingSettings, WordPlaylist } from '../sim/types.ts';
import { formatActorDisplayName } from '../sim/actorModes.ts';
import { SpellingWordForm } from './spelling/SpellingWordForm.tsx';

export { WordBuilderHUD, QuizHUD, type SpellingHudState } from './spelling/SpellingHuds.tsx';

export type EduPanelSection = 'all' | 'spell' | 'az' | 'shapes' | 'quiz';

interface SpellingPanelProps {
  spelling: SpellingSettings;
  playlists: WordPlaylist[];
  quiz: QuizState;
  tourActors?: SceneObject[];
  section?: EduPanelSection;
  hideActorPicker?: boolean;
  onUpdate: (patch: Partial<SpellingSettings>) => void;
  onStartSpelling: () => void;
  onStopSpelling: () => void;
  onSavePlaylist: (name: string, rawInput: string) => void;
  onDeletePlaylist: (id: string) => void;
  onStartAutoTour: (kind: 'az' | 'shapes') => void;
  onToggleQuiz: () => void;
}

export function SpellingControls({
  spelling,
  playlists,
  quiz,
  tourActors = [],
  section = 'all',
  hideActorPicker = false,
  onUpdate,
  onStartSpelling,
  onStopSpelling,
  onSavePlaylist,
  onDeletePlaylist,
  onStartAutoTour,
  onToggleQuiz,
}: SpellingPanelProps) {
  const selectableVehicles = tourActors.filter((o) => o.interaction === 'vehicle');
  const selectableAircraft = tourActors.filter((o) => o.interaction === 'aircraft');
  const selectableCharacters = tourActors.filter((o) => o.interaction === 'character');
  const hasCurrentActor = Boolean(
    spelling.tourActorId && tourActors.some((o) => o.id === spelling.tourActorId),
  );
  const hasActors =
    selectableVehicles.length > 0 || selectableAircraft.length > 0 || selectableCharacters.length > 0;

  const renderVoiceToggle = () => (
    <div className="flex items-center gap-1 rounded bg-slate-900/90 p-0.5 border border-slate-700/60">
      {(['en', 'id'] as const).map((lang) => (
        <button
          key={lang}
          type="button"
          onClick={() => onUpdate({ voiceLang: lang })}
          className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase cursor-pointer transition-colors ${
            spelling.voiceLang === lang
              ? 'bg-sky-500 text-slate-950'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          {lang}
        </button>
      ))}
    </div>
  );

  const renderActorPicker = (label = 'Objek Utama (Eja / A→Z / Shape)') =>
    !hideActorPicker && hasActors ? (
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[9px]">
          <span className="font-bold uppercase tracking-wider text-amber-300">{label}</span>
        </div>
        <select
          value={hasCurrentActor ? (spelling.tourActorId ?? '') : ''}
          onChange={(e) => onUpdate({ tourActorId: e.target.value || null })}
          aria-label="Pilih Objek Utama untuk Eja Kata, Auto A-Z, dan Shape Tour"
          className="w-full px-2 py-1.5 rounded bg-slate-900 border border-amber-400/45 text-[10px] font-semibold text-slate-100 focus:outline-none focus:border-amber-300 cursor-pointer"
        >
          <option value="">Acak (Random)</option>
          {selectableVehicles.length > 0 && (
            <optgroup label="Kendaraan & Traktor">
              {selectableVehicles.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}{o.isParked ? ' (Parkir)' : ''}
                </option>
              ))}
            </optgroup>
          )}
          {selectableAircraft.length > 0 && (
            <optgroup label="Pesawat & Helikopter">
              {selectableAircraft.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}{o.isParked ? ' (Parkir)' : ''}
                </option>
              ))}
            </optgroup>
          )}
          {selectableCharacters.length > 0 && (
            <optgroup label="Karakter">
              {selectableCharacters.map((o) => (
                <option key={o.id} value={o.id}>
                  {formatActorDisplayName(o)}
                </option>
              ))}
            </optgroup>
          )}
        </select>
      </div>
    ) : null;

  if (section === 'az') {
    const customAzVal = spelling.customAzInput ?? '';
    return (
      <div className="space-y-2">
        {renderActorPicker('Objek Utama Auto A→Z')}
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-300"><Route className="w-3 h-3" /> Auto A→Z</span>
          {renderVoiceToggle()}
        </div>
        <div className="space-y-1">
          <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-300">Custom Huruf / Kata (Opsional)</label>
          <input type="text" value={customAzVal} onChange={(e) => onUpdate({ customAzInput: e.target.value })} placeholder="Kosong = A–Z · Contoh: apel, jeruk, budi" className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-amber-400/40 text-[11px] font-semibold text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-300" />
          <p className="text-[9px] text-slate-400 leading-snug">
            {customAzVal.trim()
              ? 'Tiap kata selesai: subtitle tengah + baca + Cuci Mobil & Bangun Jembatan!'
              : 'Tiap 4 huruf: Cuci Mobil → Bangun Jembatan (1–5) → Susun Pola!'}
          </p>
        </div>
        <button type="button" onClick={() => onStartAutoTour('az')} title="Buat jalur otomatis melewati balok A→Z (atau custom multi-kata) + Cuci Mobil, Jembatan & Pola" className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer transition-colors shadow">
          <Play className="w-3.5 h-3.5 fill-current" /><span>{customAzVal.trim() ? 'Mulai A→Z Custom' : 'Mulai Auto A→Z'}</span>
        </button>
      </div>
    );
  }

  if (section === 'shapes') {
    return (
      <div className="space-y-2">
        {renderActorPicker('Objek Utama Shape Tour')}
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-fuchsia-300"><Shapes className="w-3 h-3" /> Shape Tour</span>
          {renderVoiceToggle()}
        </div>
        <p className="text-[9px] text-slate-400 leading-snug">Tiap 3 bentuk: Cuci Mobil → Bangun Jembatan (1–5) → Susun Pola!</p>
        <button type="button" onClick={() => onStartAutoTour('shapes')} title="Buat jalur otomatis melewati 10 bentuk 3D + Cuci Mobil, Jembatan & Pola" className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-fuchsia-500 hover:bg-fuchsia-400 text-white text-xs font-extrabold cursor-pointer transition-colors shadow">
          <Play className="w-3.5 h-3.5 fill-current" /><span>Mulai Shape Tour</span>
        </button>
      </div>
    );
  }

  if (section === 'quiz') {
    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
            <HelpCircle className="w-3 h-3" /> Find It! Quiz
          </span>
          {renderVoiceToggle()}
        </div>
        <div className="flex items-center justify-between px-2.5 py-1.5 rounded-md bg-slate-900/80 border border-slate-700/50 text-[11px]">
          <span className="text-slate-300 flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5 text-amber-400" /> Skor Saat Ini
          </span>
          <span className="font-mono-num font-black text-amber-300">{quiz.score}</span>
        </div>
        <button
          type="button"
          onClick={onToggleQuiz}
          className={`w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-extrabold border cursor-pointer transition-colors shadow ${
            quiz.active
              ? 'bg-rose-500 hover:bg-rose-400 text-white border-rose-300'
              : 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-200'
          }`}
        >
          {quiz.active ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
          <span>{quiz.active ? `Stop Kuis "Find It!" (Skor ${quiz.score})` : 'Mulai Kuis "Find It!"'}</span>
        </button>
      </div>
    );
  }

  const showOnlySpell = section === 'spell';
  return (
    <div className="space-y-2">
      {renderActorPicker(showOnlySpell ? 'Objek Utama Eja Kata' : 'Objek Utama (Eja / A→Z / Shape)')}
      {!showOnlySpell && (
        <>
          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => onStartAutoTour('az')}
              className="flex items-center justify-center gap-1 py-1.5 px-1 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-[10px] font-bold text-amber-200 cursor-pointer transition-colors"
            >
              <Route className="w-3 h-3" /> Auto A→Z
            </button>
            <button
              type="button"
              onClick={() => onStartAutoTour('shapes')}
              className="flex items-center justify-center gap-1 py-1.5 px-1 rounded bg-fuchsia-500/20 hover:bg-fuchsia-500/30 border border-fuchsia-400/40 text-[10px] font-bold text-fuchsia-200 cursor-pointer transition-colors"
            >
              <Shapes className="w-3 h-3" /> Shape Tour
            </button>
          </div>
          <button
            type="button"
            onClick={onToggleQuiz}
            className={`w-full flex items-center justify-center gap-1.5 py-1.5 rounded text-[10px] font-bold border cursor-pointer transition-colors ${
              quiz.active
                ? 'bg-amber-400 text-slate-950 border-white shadow'
                : 'bg-slate-800 hover:bg-slate-700 text-amber-200 border-amber-400/35'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>{quiz.active ? `Stop Kuis "Find It!" (Skor ${quiz.score})` : 'Mulai Kuis "Find It!"'}</span>
          </button>
        </>
      )}
      <SpellingWordForm
        spelling={spelling}
        playlists={playlists}
        onUpdate={onUpdate}
        onStartSpelling={onStartSpelling}
        onStopSpelling={onStopSpelling}
        onSavePlaylist={onSavePlaylist}
        onDeletePlaylist={onDeletePlaylist}
        renderVoiceToggle={renderVoiceToggle}
      />
    </div>
  );
}
