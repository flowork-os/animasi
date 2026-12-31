import type { EndCtaText, EngageAction, ShowGuessPrompt } from '../sim/showEngagement.ts';

const ACTION_STYLE: Record<EngageAction, string> = {
  like: 'bg-blue-600/95 border-blue-300',
  subscribe: 'bg-red-600/95 border-red-300',
  comment: 'bg-amber-600/95 border-amber-300',
};

const ACTION_ICON: Record<EngageAction, string> = {
  like: '👍',
  subscribe: '🔔',
  comment: '💬',
};

export function ShowGuessCard({
  prompt,
  shortMode = false,
  compactTop = false,
}: {
  prompt: ShowGuessPrompt;
  shortMode?: boolean;
  compactTop?: boolean;
}) {
  const stackVertical = shortMode && prompt.choices.length >= 3;
  return (
    <div className={`pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3 ${compactTop ? 'top-[10.5%]' : 'top-[17%]'}`}>
      <div
        className={`w-full rounded-2xl border-2 border-amber-300 bg-[#0a0e18]/90 px-3 py-2 text-center shadow-2xl backdrop-blur-md ${
          shortMode ? 'max-w-[380px]' : 'max-w-[540px]'
        }`}
      >
        <div className={`font-black tracking-wide text-amber-300 drop-shadow ${shortMode ? 'text-base' : 'text-xl sm:text-2xl'}`}>
          {prompt.title}
        </div>
        <div className={`mt-0.5 font-extrabold text-slate-100 ${shortMode ? 'text-[11px]' : 'text-xs'}`}>
          {prompt.subtitle}
        </div>
        <div className={`mt-2 grid gap-2 ${stackVertical ? 'grid-cols-1' : prompt.choices.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
          {prompt.choices.map((c) => (
            <div
              key={`${c.action}-${c.vehicleLabel}`}
              className={`rounded-xl border-2 px-2 py-1.5 shadow-lg ${ACTION_STYLE[c.action]} ${
                stackVertical ? 'flex items-center justify-between gap-2' : 'flex flex-col items-center'
              }`}
              style={{ borderColor: c.colorHex }}
            >
              <span className="text-[10px] font-black tracking-wide text-white sm:text-[11px]">
                {ACTION_ICON[c.action]} {c.badgeText}
              </span>
              <span className="truncate text-xs font-extrabold text-amber-100">
                {c.vehicleLabel}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ShowEndCtaBanner({
  cta,
  shortMode = false,
}: {
  cta: EndCtaText;
  shortMode?: boolean;
}) {
  return (
    <div className={`pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3 ${shortMode ? 'bottom-[120px]' : 'bottom-[104px]'}`}>
      <div
        className={`w-full rounded-2xl border-2 border-amber-300 bg-emerald-950/92 px-4 py-2.5 text-center shadow-2xl backdrop-blur-md ${
          shortMode ? 'max-w-[380px]' : 'max-w-[660px]'
        }`}
      >
        <div className={`font-black tracking-wide text-amber-300 ${shortMode ? 'text-xl' : 'text-2xl sm:text-3xl'}`}>
          🎉 {cta.headline}
        </div>
        <div className={`mt-0.5 font-extrabold text-white ${shortMode ? 'text-xs' : 'text-sm sm:text-base'}`}>
          {cta.subline}
        </div>
      </div>
    </div>
  );
}
