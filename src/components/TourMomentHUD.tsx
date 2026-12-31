import type { TourMomentHudSnapshot } from '../sim/tourMoments/index.ts';

interface TourMomentHUDProps {
  hud: TourMomentHudSnapshot;
  shortMode?: boolean;
}

export function TourMomentHUD({ hud, shortMode = false }: TourMomentHUDProps) {
  if (hud.kind === 'word_complete') {
    const wordText = (hud.wordLabel ?? hud.subtitle).toUpperCase();
    return (
      <div className="fixed inset-0 z-30 pointer-events-none flex items-center justify-center px-4">
        <div
          className={`flex w-full flex-col items-center gap-2 rounded-3xl border-4 border-emerald-300 bg-[#0b1220]/94 px-6 py-5 text-center shadow-[0_0_55px_rgba(52,211,153,0.5)] ${
            shortMode ? 'max-w-[340px]' : 'max-w-xl'
          }`}
        >
          <span className="rounded-lg bg-emerald-300 px-3 py-0.5 text-[11px] font-black uppercase tracking-widest text-slate-950">
            {hud.title}
          </span>
          <h2 className="text-4xl sm:text-6xl font-black uppercase tracking-wider text-white drop-shadow-[0_4px_14px_rgba(0,0,0,0.9)]">
            {wordText}
          </h2>
          <p className="text-xs sm:text-sm font-bold text-emerald-200">{hud.subtitle}</p>
        </div>
      </div>
    );
  }

  if (hud.kind === 'shadow_stop' || hud.kind === 'sound_mystery' || hud.kind === 'traffic_light' || hud.kind === 'squeeze_gate') {
    const isReveal = hud.phase === 'shadow_reveal' || hud.phase === 'sound_reveal' || hud.phase === 'light_green' || hud.phase === 'squeeze_pass';
    const accent = isReveal ? '#34d399' : (hud.accentColor ?? '#fbbf24');
    return (
      <div className="fixed inset-0 z-30 pointer-events-none flex flex-col items-center justify-between py-[12vh] px-4">
        <div className="flex flex-col items-center gap-3">
          <div
            className="rounded-3xl border-4 px-6 py-3 text-center shadow-2xl bg-[#0d131c]/92"
            style={{ borderColor: accent }}
          >
            <div className="text-[11px] font-black uppercase tracking-widest text-amber-200">{hud.title}</div>
            <h2 className="text-2xl sm:text-4xl font-black uppercase tracking-wide text-white drop-shadow">
              {hud.subtitle}
            </h2>
          </div>
          {!isReveal && (hud.countdown ?? 0) > 0 && (
            <div
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl border-[6px] bg-[#0d131c]/95 flex items-center justify-center text-6xl font-black shadow-[0_0_40px_rgba(251,191,36,0.55)]"
              style={{ borderColor: accent, color: accent }}
            >
              {hud.countdown}
            </div>
          )}
        </div>
        {hud.choices && hud.choices.length > 0 && (
          <div className={`grid grid-cols-3 gap-2 w-full ${shortMode ? 'max-w-sm' : 'max-w-xl'}`}>
            {hud.choices.map((ch) => {
              const win = isReveal && ch.isCorrect;
              const dim = isReveal && !ch.isCorrect;
              return (
                <div
                  key={ch.id}
                  className={`rounded-2xl border-2 px-2 py-2.5 text-center font-black text-xs sm:text-sm text-white transition-all ${
                    win ? 'bg-emerald-600/95 border-emerald-200 scale-105' : 'bg-[#0d131c]/90'
                  } ${dim ? 'opacity-40' : ''}`}
                  style={{ borderColor: win ? '#a7f3d0' : ch.colorHex }}
                >
                  {ch.emoji ? `${ch.emoji} ` : ''}{hud.lang === 'id' ? ch.labelId : ch.labelEn}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  const accent = hud.accentColor ?? (hud.kind === 'car_wash' ? '#38bdf8' : hud.kind === 'bridge_count' ? '#facc15' : '#e879f9');
  const plankTotal = hud.plankTotal ?? 5;
  const planksPlaced = hud.planksPlaced ?? 0;

  return (
    <div
      className={`fixed left-1/2 -translate-x-1/2 z-30 pointer-events-none px-3 ${
        shortMode ? 'bottom-[15%] w-[90%] max-w-sm' : 'bottom-6 w-[92%] max-w-md'
      }`}
    >
      <div
        className="rounded-2xl bg-slate-950/88 backdrop-blur-md border-2 shadow-2xl px-4 py-2.5 text-center"
        style={{ borderColor: accent }}
      >
        <div className="flex items-center justify-center gap-2 mb-1.5">
          <span
            className="px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase text-slate-950"
            style={{ backgroundColor: accent }}
          >
            {hud.title}
          </span>
        </div>
        <p className="text-sm sm:text-base font-extrabold text-white leading-snug drop-shadow">
          {hud.subtitle}
        </p>
        {(hud.kind === 'car_wash' || hud.kind === 'color_splash' || hud.kind === 'mud_pit' || hud.kind === 'jump_ramp_ring') && (
          <div className="mt-2 h-2 w-full rounded-full bg-slate-800 overflow-hidden">
            <div className="h-full transition-all duration-150" style={{ width: `${Math.round(hud.progress * 100)}%`, backgroundColor: accent }} />
          </div>
        )}
        {hud.kind === 'garage_match' && hud.choices && (
          <div className="mt-2 flex items-center justify-center gap-2">
            {hud.choices.map((ch) => (
              <div
                key={ch.id}
                className={`px-3 py-1 rounded-lg text-xs font-black text-slate-950 border-2 ${
                  hud.phase === 'garage_done' && !ch.isCorrect ? 'opacity-35 border-transparent' : 'border-white/70'
                }`}
                style={{ backgroundColor: ch.colorHex }}
              >
                {hud.lang === 'id' ? ch.labelId : ch.labelEn}
              </div>
            ))}
          </div>
        )}
        {(hud.kind === 'bridge_count' || hud.kind === 'animal_crossing' || hud.kind === 'rail_crossing' || hud.kind === 'toll_gate_count' || hud.kind === 'domino_chain' || hud.kind === 'fragile_bridge') && (
          <div className="mt-2 flex items-center justify-center gap-1.5">
            {Array.from({ length: plankTotal }, (_, idx) => (
              <div
                key={idx + 1}
                className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-black border-2 transition-all ${
                  idx < planksPlaced
                    ? 'bg-amber-400 border-white text-slate-950 scale-105 shadow-md'
                    : 'bg-slate-800/90 border-slate-600 text-slate-400'
                }`}
              >
                {idx + 1}
              </div>
            ))}
          </div>
        )}
        {hud.kind === 'pattern_train' && hud.patternSequence && hud.patternAnswer && (
          <div className="mt-2 flex items-center justify-center gap-1.5 flex-wrap">
            {hud.patternSequence.map((tok, idx) => (
              <div
                key={`${tok.id}_${idx}`}
                className="flex flex-col items-center px-2 py-1 rounded-lg border border-white/40 min-w-[50px]"
                style={{ backgroundColor: tok.colorHex }}
              >
                <span className="text-[10px] font-black text-white drop-shadow">
                  {hud.lang === 'id' ? tok.labelId : tok.labelEn}
                </span>
              </div>
            ))}
            <span className="text-slate-300 font-black text-sm px-0.5">→</span>
            {hud.patternRevealed ? (
              <div
                className="flex flex-col items-center px-2.5 py-1 rounded-lg border-2 border-white shadow-lg min-w-[56px]"
                style={{ backgroundColor: hud.patternAnswer.colorHex }}
              >
                <span className="text-[10px] font-black text-white drop-shadow">
                  {hud.lang === 'id' ? hud.patternAnswer.labelId : hud.patternAnswer.labelEn}
                </span>
              </div>
            ) : (
              <div className="px-3 py-1 rounded-lg border-2 border-dashed border-amber-300 bg-slate-900 text-amber-300 text-xs font-black">
                ?
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
