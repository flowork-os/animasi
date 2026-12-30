import type { WeaponIconShape } from '../../sim/battleHud.ts';

export function WeaponSilhouetteIcon({
  shape,
  color,
}: {
  shape: WeaponIconShape;
  color: string;
}) {
  const stroke = '#0b1017';
  switch (shape) {
    case 'sniper':
      return (
        <svg viewBox="0 0 64 26" className="w-12 h-5 shrink-0" aria-hidden="true">
          <path d="M4 15h14l4-4h38v3H42l-2 3H25l-4 6h-5l3-6H4z" fill={color} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
          <rect x="24" y="6" width="16" height="4" rx="1" fill="#e2e8f0" stroke={stroke} strokeWidth="1.2" />
          <line x1="20" y1="8" x2="24" y2="8" stroke="#38bdf8" strokeWidth="1.5" />
          <line x1="40" y1="8" x2="44" y2="8" stroke="#38bdf8" strokeWidth="1.5" />
        </svg>
      );
    case 'bazooka':
      return (
        <svg viewBox="0 0 64 26" className="w-12 h-5 shrink-0" aria-hidden="true">
          <rect x="6" y="8" width="44" height="10" rx="2" fill={color} stroke={stroke} strokeWidth="1.5" />
          <path d="M50 6l9 7-9 7z" fill="#fef08a" stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
          <rect x="20" y="18" width="6" height="6" rx="1" fill="#cbd5e1" stroke={stroke} strokeWidth="1.2" />
          <rect x="33" y="4" width="6" height="4" rx="1" fill="#e2e8f0" stroke={stroke} strokeWidth="1.1" />
        </svg>
      );
    case 'missile':
      return (
        <svg viewBox="0 0 64 26" className="w-12 h-5 shrink-0" aria-hidden="true">
          <path d="M10 9h34l12 4-12 4H10l4-4z" fill={color} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M12 9L5 3h9l5 6M12 17l-7 6h9l5-6" fill="#fecaca" stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="42" cy="13" r="2.2" fill="#fef08a" />
        </svg>
      );
    case 'mg':
    case 'smg':
      return (
        <svg viewBox="0 0 64 26" className="w-12 h-5 shrink-0" aria-hidden="true">
          <path d="M8 9h32v4h16v3H40v2H26l-3 5h-5l2-5h-7v-3H8z" fill={color} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
          <rect x="28" y="15" width="5" height="9" rx="1" transform="rotate(-12 28 15)" fill="#e2e8f0" stroke={stroke} strokeWidth="1.2" />
          <line x1="12" y1="12" x2="36" y2="12" stroke="#0f172a" strokeWidth="1.5" strokeDasharray="3 2" />
        </svg>
      );
    case 'plasma':
    case 'laser':
      return (
        <svg viewBox="0 0 64 26" className="w-12 h-5 shrink-0" aria-hidden="true">
          <path d="M6 10h26l6-3h20v4H42l-2 2 2 2h16v4H38l-6-3H6z" fill={color} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="28" cy="13" r="3" fill="#ffffff" />
          <line x1="44" y1="9" x2="56" y2="9" stroke="#e0f2fe" strokeWidth="1.8" />
        </svg>
      );
    case 'pulse':
      return (
        <svg viewBox="0 0 64 26" className="w-12 h-5 shrink-0" aria-hidden="true">
          <circle cx="32" cy="13" r="5" fill={color} stroke={stroke} strokeWidth="1.4" />
          <circle cx="32" cy="13" r="9.5" fill="none" stroke={color} strokeWidth="2" strokeDasharray="8 4" />
          <path d="M10 13h9M45 13h9" stroke="#e0f2fe" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'flame':
      return (
        <svg viewBox="0 0 64 26" className="w-12 h-5 shrink-0" aria-hidden="true">
          <rect x="6" y="10" width="32" height="7" rx="2" fill="#cbd5e1" stroke={stroke} strokeWidth="1.4" />
          <path d="M38 13c4-7 13-9 18-4-4 1-5 3-2 4 3 1 1 5-4 6-5 1-10-1-12-6z" fill={color} stroke="#fef08a" strokeWidth="1.2" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 64 26" className="w-12 h-5 shrink-0" aria-hidden="true">
          <path d="M8 9h38l4 4-4 4H8z" fill={color} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="14" cy="13" r="5" fill="#e2e8f0" stroke={stroke} strokeWidth="1.3" />
          <rect x="46" y="11" width="12" height="4" rx="1" fill="#fef08a" stroke={stroke} strokeWidth="1.1" />
        </svg>
      );
  }
}
