import type { BattleMinimapBlip } from '../../sim/battleHud.ts';

export function TacticalRadar({
  blips,
  sweepDeg,
  zoneCode,
  compact,
}: {
  blips: BattleMinimapBlip[];
  sweepDeg: number;
  zoneCode: string;
  compact: boolean;
}) {
  const sz = compact ? 84 : 102;
  const half = sz / 2;
  const r = half - 5;

  return (
    <div
      className="relative rounded-full overflow-hidden border border-sky-400/55 shadow-[0_6px_20px_rgba(0,0,0,0.65)]"
      style={{
        width: sz,
        height: sz,
        backgroundColor: 'rgba(6, 14, 24, 0.88)',
      }}
      aria-label="Tactical Radar"
    >
      <svg width={sz} height={sz} viewBox={`0 0 ${sz} ${sz}`} className="block">
        <circle cx={half} cy={half} r={r} fill="none" stroke="rgba(56,189,248,0.28)" strokeWidth="1" />
        <circle cx={half} cy={half} r={r * 0.66} fill="none" stroke="rgba(56,189,248,0.2)" strokeWidth="1" strokeDasharray="3 3" />
        <circle cx={half} cy={half} r={r * 0.33} fill="none" stroke="rgba(56,189,248,0.18)" strokeWidth="1" />
        <line x1={half} y1={5} x2={half} y2={sz - 5} stroke="rgba(56,189,248,0.2)" strokeWidth="1" />
        <line x1={5} y1={half} x2={sz - 5} y2={half} stroke="rgba(56,189,248,0.2)" strokeWidth="1" />

        <g transform={`rotate(${sweepDeg} ${half} ${half})`}>
          <path
            d={`M ${half} ${half} L ${half} ${half - r} A ${r} ${r} 0 0 1 ${half + r * 0.68} ${half - r * 0.73} Z`}
            fill="rgba(56,189,248,0.22)"
          />
          <line x1={half} y1={half} x2={half} y2={half - r} stroke="rgba(125,211,252,0.85)" strokeWidth="1.2" />
        </g>

        {blips.map((b) => {
          const cx = half + b.nx * (r - 3);
          const cy = half + b.ny * (r - 3);
          if (b.kind === 'hero') {
            const deg = b.yawRad !== undefined ? (-b.yawRad * 180) / Math.PI : 0;
            return (
              <g key={b.id} transform={`translate(${cx} ${cy}) rotate(${deg})`}>
                <polygon points="0,-6 4.5,5 0,2.5 -4.5,5" fill="#38bdf8" stroke="#082f49" strokeWidth="1" />
              </g>
            );
          }
          if (b.kind === 'boss') {
            return (
              <g key={b.id} transform={`translate(${cx} ${cy})`}>
                <circle r="6" fill="none" stroke="#fb7185" strokeWidth="1.3" opacity="0.85" />
                <polygon points="0,-5 4.5,0 0,5 -4.5,0" fill="#f43f5e" stroke="#ffffff" strokeWidth="0.9" />
              </g>
            );
          }
          if (b.kind === 'airdrop') {
            return (
              <g key={b.id} transform={`translate(${cx} ${cy})`}>
                <rect x="-3.5" y="-3.5" width="7" height="7" rx="1" fill="#38bdf8" stroke="#ffffff" strokeWidth="1" />
                <circle r="6.5" fill="none" stroke="#7dd3fc" strokeWidth="1" opacity="0.7" />
              </g>
            );
          }
          if (b.kind === 'meteor') {
            return (
              <circle key={b.id} cx={cx} cy={cy} r="4.8" fill="rgba(239,68,68,0.28)" stroke="#ef4444" strokeWidth="1.2" />
            );
          }
          if (b.kind === 'zone') {
            return (
              <circle key={b.id} cx={cx} cy={cy} r="5.5" fill="rgba(16,185,129,0.28)" stroke="#34d399" strokeWidth="1.4" />
            );
          }
          const fill =
            b.kind === 'monster' ? '#f97316' : b.kind === 'gank' ? '#facc15' : '#ef4444';
          const dotR = b.kind === 'monster' ? 3.5 : 2.8;
          return <circle key={b.id} cx={cx} cy={cy} r={dotR} fill={fill} stroke="#0f172a" strokeWidth="0.8" />;
        })}

        <text
          x={half}
          y={11}
          textAnchor="middle"
          fill="#bae6fd"
          fontSize="7"
          fontWeight="900"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          N
        </text>
      </svg>
      <div className="pointer-events-none absolute bottom-0.5 inset-x-0 flex justify-center">
        <span
          className="px-1.5 rounded text-[7px] font-mono-num font-black tracking-wider text-sky-200/95"
          style={{ backgroundColor: 'rgba(8, 15, 26, 0.85)' }}
        >
          {zoneCode}
        </span>
      </div>
    </div>
  );
}
