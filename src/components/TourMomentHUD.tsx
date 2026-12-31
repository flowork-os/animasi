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
          <p className="text-xs sm:text-sm font-bold text-emerald-200">
            {hud.subtitle}
          </p>
        </div>
      </div>
    );
  }

  const accentBorder =
    hud.kind === 'car_wash'
      ? 'border-cyan-300/80'
      : hud.kind === 'bridge_count'
        ? 'border-amber-300/85'
        : 'border-fuchsia-300/85';
  const badgeBg =
    hud.kind === 'car_wash'
      ? 'bg-sky-500 text-slate-950'
      : hud.kind === 'bridge_count'
        ? 'bg-amber-400 text-slate-950'
        : 'bg-fuchsia-500 text-white';

  const plankTotal = hud.plankTotal ?? 5;
  const planksPlaced = hud.planksPlaced ?? 0;

  return (
    <div
      className={`fixed left-1/2 -translate-x-1/2 z-30 pointer-events-none px-3 ${
        shortMode ? 'bottom-[15%] w-[90%] max-w-sm' : 'bottom-6 w-[92%] max-w-md'
      }`}
    >
      <div
        className={`rounded-2xl bg-slate-950/88 backdrop-blur-md border-2 ${accentBorder} shadow-2xl px-4 py-2.5 text-center`}
      >
        <div className="flex items-center justify-center gap-2 mb-1.5">
          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase ${badgeBg}`}>
            {hud.title}
          </span>
        </div>

        <p className="text-sm sm:text-base font-extrabold text-white leading-snug drop-shadow">
          {hud.subtitle}
        </p>

        {hud.kind === 'car_wash' && (
          <div className="mt-2 h-2 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 via-sky-300 to-white transition-all duration-150"
              style={{ width: `${Math.round(hud.progress * 100)}%` }}
            />
          </div>
        )}

        {hud.kind === 'bridge_count' && (
          <div className="mt-2 flex items-center justify-center gap-1.5">
            {Array.from({ length: plankTotal }, (_, idx) => {
              const num = idx + 1;
              const filled = idx < planksPlaced;
              return (
                <div
                  key={num}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-black border-2 transition-all ${
                    filled
                      ? 'bg-amber-400 border-white text-slate-950 scale-105 shadow-md'
                      : 'bg-slate-800/90 border-slate-600 text-slate-400'
                  }`}
                >
                  {num}
                </div>
              );
            })}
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
