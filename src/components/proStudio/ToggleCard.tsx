export function ToggleCard({
  title,
  desc,
  active,
  onClick,
}: {
  title: string;
  desc: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
        active
          ? 'bg-amber-500/15 border-amber-400/60 text-slate-100'
          : 'bg-slate-900/70 border-slate-700/50 text-slate-200 hover:border-slate-500'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-bold">{title}</div>
        <span
          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
            active ? 'bg-amber-500 text-slate-950' : 'bg-slate-700 text-slate-300'
          }`}
        >
          {active ? 'ON' : 'OFF'}
        </span>
      </div>
      <div className="text-[11px] text-slate-400 mt-1">{desc}</div>
    </button>
  );
}
