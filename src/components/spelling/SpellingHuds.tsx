import { HelpCircle, Trophy, Volume2 } from 'lucide-react';
import type { QuizState } from '../../sim/types.ts';

export interface SpellingHudState {
  word: string;
  wordIndex: number;
  totalWords: number;
  hitCount: number;
  nextLetterIndex: number;
  secToNextLetter: number;
  phase: 'approach' | 'driving' | 'celebrating';
  colors: string[];
  archetypeLabel?: string;
}

export function WordBuilderHUD({
  state,
  shortMode = false,
}: {
  state: SpellingHudState;
  shortMode?: boolean;
}) {
  const isCelebrating = state.phase === 'celebrating';
  const len = Math.max(1, state.word.length);
  const tileClass = shortMode
    ? len >= 8
      ? 'w-6 h-7 text-xs rounded-md'
      : len >= 6
        ? 'w-7 h-8 text-sm rounded-lg'
        : 'w-9 h-10 text-xl rounded-xl'
    : 'w-11 h-12 text-2xl rounded-xl';

  return (
    <div
      className={`fixed left-1/2 -translate-x-1/2 z-40 pointer-events-none flex flex-col items-center gap-1.5 ${
        shortMode ? 'top-16 max-w-[min(calc(100vh*9/16-24px),92vw)]' : 'top-16'
      }`}
    >
      <div
        className={`flex items-center justify-center ${
          shortMode ? 'gap-1 px-2.5 py-2' : 'gap-2 px-4 py-2.5'
        } rounded-2xl border-2 shadow-2xl transition-transform duration-300 ${
          isCelebrating
            ? 'bg-gradient-to-r from-amber-400 via-pink-500 to-sky-500 border-white scale-105'
            : 'bg-[#0c131f]/88 border-white/40 scale-100'
        }`}
      >
        {state.word.split('').map((ch, idx) => {
          const hit = idx < state.hitCount;
          const isNext = !isCelebrating && idx === state.nextLetterIndex;
          const bg = state.colors[idx % state.colors.length] ?? '#3b82f6';
          return (
            <div
              key={`${state.word}-${idx}`}
              className={`${tileClass} flex items-center justify-center border-2 font-black transition-all duration-200 ${
                hit
                  ? 'text-white border-white shadow-lg scale-105'
                  : isNext
                    ? 'text-white/95 border-amber-300 bg-slate-800/90 scale-105 ring-2 ring-amber-400/70'
                    : 'text-slate-500 border-slate-600/60 bg-slate-900/70'
              }`}
              style={hit ? { backgroundColor: bg } : undefined}
            >
              {ch}
            </div>
          );
        })}
      </div>

      {isCelebrating ? (
        <div className="flex items-center gap-1.5 px-4 py-1 rounded-full bg-white text-slate-950 font-black text-xs sm:text-sm tracking-widest uppercase shadow-xl">
          <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
          <span>{state.word}!</span>
        </div>
      ) : (
        <div className="px-3 py-0.5 rounded-full bg-[#0c131f]/85 border border-slate-500/40 text-[10px] font-bold tracking-wider uppercase text-slate-200 text-center whitespace-nowrap">
          {state.archetypeLabel && !shortMode ? (
            <>
              <span className="text-emerald-300">{state.archetypeLabel}</span> ·{' '}
            </>
          ) : null}
          {state.wordIndex + 1}/{state.totalWords} · Next{' '}
          <span className="text-amber-300">{state.word[state.nextLetterIndex] ?? ''}</span>{' '}
          <span className="font-mono-num text-sky-300">({state.secToNextLetter.toFixed(1)}s)</span>
        </div>
      )}
    </div>
  );
}

export function QuizHUD({
  quiz,
  lang,
  shortMode = false,
}: {
  quiz: QuizState;
  lang: 'en' | 'id';
  shortMode?: boolean;
}) {
  if (!quiz.active || !quiz.targetObjectId) return null;
  const prompt = lang === 'id' ? quiz.promptId : quiz.promptEn;

  return (
    <div
      className={`fixed top-16 left-1/2 -translate-x-1/2 z-40 pointer-events-none flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-[#0d131c]/92 border-2 border-amber-400 shadow-2xl ${
        shortMode ? 'max-w-[min(calc(100vh*9/16-24px),92vw)]' : ''
      }`}
    >
      <div
        className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-black text-base border-2 border-white shadow shrink-0"
        style={{ backgroundColor: quiz.targetColor }}
      >
        {quiz.targetLabel.length <= 2 ? quiz.targetLabel : <HelpCircle className="w-5 h-5" />}
      </div>
      <div className="leading-tight min-w-0">
        <div className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
          Find It! Quiz
        </div>
        <div className={`${shortMode ? 'text-xs' : 'text-base sm:text-lg'} font-black text-white truncate`}>
          {prompt}
        </div>
      </div>
      <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-amber-400 text-slate-950 font-black text-xs shrink-0">
        <Trophy className="w-3.5 h-3.5" />
        <span className="font-mono-num">{quiz.score}</span>
      </div>
    </div>
  );
}
