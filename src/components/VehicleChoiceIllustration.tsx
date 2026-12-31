interface VehicleChoiceIllustrationProps {
  assetId?: string;
  colorHex: string;
  className?: string;
}

/**
 * Crisp side-profile vehicle artwork for hook choice cards (LIKE / SUBSCRIBE / KOMEN).
 * Distinct silhouettes for every Squeeze Gate contender so kids recognize each vehicle at a glance.
 */
export function VehicleChoiceIllustration({
  assetId = '',
  colorHex,
  className = 'h-10 w-full',
}: VehicleChoiceIllustrationProps) {
  const wheel = '#111827';
  const rim = '#cbd5e1';
  const glass = '#bae6fd';
  const dark = '#1e293b';

  return (
    <svg
      viewBox="0 0 120 60"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {assetId === 'tank_mini' ? (
        <g>
          <rect x="46" y="18" width="38" height="14" rx="5" fill={colorHex} stroke={dark} strokeWidth="2" />
          <rect x="82" y="21" width="24" height="5" rx="2" fill={dark} />
          <rect x="18" y="30" width="84" height="16" rx="8" fill={colorHex} stroke={dark} strokeWidth="2" />
          <rect x="16" y="42" width="88" height="12" rx="6" fill={wheel} />
          {[28, 44, 60, 76, 92].map((cx) => (
            <circle key={cx} cx={cx} cy="48" r="4" fill={rim} />
          ))}
        </g>
      ) : assetId === 'monster_truck' ? (
        <g>
          <path d="M22 28 L34 14 L74 14 L86 26 L102 28 L104 38 L18 38 Z" fill={colorHex} stroke={dark} strokeWidth="2" />
          <polygon points="38,16 68,16 76,26 36,26" fill={glass} />
          <rect x="30" y="34" width="60" height="8" fill={dark} />
          <circle cx="34" cy="45" r="13" fill={wheel} stroke={dark} strokeWidth="2" />
          <circle cx="34" cy="45" r="5" fill={rim} />
          <circle cx="86" cy="45" r="13" fill={wheel} stroke={dark} strokeWidth="2" />
          <circle cx="86" cy="45" r="5" fill={rim} />
        </g>
      ) : assetId === 'city_bus' ? (
        <g>
          <rect x="10" y="14" width="100" height="32" rx="6" fill={colorHex} stroke={dark} strokeWidth="2" />
          {[16, 34, 52, 70, 88].map((wx) => (
            <rect key={wx} x={wx} y="20" width="14" height="12" rx="2" fill={glass} />
          ))}
          <rect x="10" y="36" width="100" height="4" fill="#ffffff" opacity="0.65" />
          <circle cx="32" cy="48" r="8.5" fill={wheel} />
          <circle cx="32" cy="48" r="3.5" fill={rim} />
          <circle cx="88" cy="48" r="8.5" fill={wheel} />
          <circle cx="88" cy="48" r="3.5" fill={rim} />
        </g>
      ) : assetId === 'cargo_truck' ? (
        <g>
          <rect x="10" y="12" width="66" height="32" rx="3" fill={colorHex} stroke={dark} strokeWidth="2" />
          <path d="M78 22 L98 22 L108 32 L108 44 L78 44 Z" fill="#f8fafc" stroke={dark} strokeWidth="2" />
          <polygon points="82,25 96,25 103,32 82,32" fill={glass} />
          <circle cx="30" cy="47" r="8.5" fill={wheel} />
          <circle cx="30" cy="47" r="3.5" fill={rim} />
          <circle cx="52" cy="47" r="8.5" fill={wheel} />
          <circle cx="52" cy="47" r="3.5" fill={rim} />
          <circle cx="94" cy="47" r="8.5" fill={wheel} />
          <circle cx="94" cy="47" r="3.5" fill={rim} />
        </g>
      ) : assetId === 'pickup_raptor' ? (
        <g>
          <path d="M12 31 L46 31 L54 18 L84 18 L96 30 L108 32 L108 44 L12 44 Z" fill={colorHex} stroke={dark} strokeWidth="2" />
          <polygon points="58,21 81,21 90,30 56,30" fill={glass} />
          <rect x="16" y="29" width="28" height="4" fill={dark} />
          <circle cx="32" cy="46" r="9.5" fill={wheel} />
          <circle cx="32" cy="46" r="4" fill={rim} />
          <circle cx="90" cy="46" r="9.5" fill={wheel} />
          <circle cx="90" cy="46" r="4" fill={rim} />
        </g>
      ) : assetId === 'suv_g63' ? (
        <g>
          <path d="M18 18 L76 18 L88 30 L106 32 L106 44 L18 44 Z" fill={colorHex} stroke={dark} strokeWidth="2" />
          <rect x="24" y="22" width="18" height="10" rx="1.5" fill={glass} />
          <rect x="46" y="22" width="16" height="10" rx="1.5" fill={glass} />
          <polygon points="66,22 75,22 83,31 66,31" fill={glass} />
          <rect x="11" y="24" width="7" height="14" rx="2" fill={wheel} />
          <circle cx="34" cy="46" r="9" fill={wheel} />
          <circle cx="34" cy="46" r="3.8" fill={rim} />
          <circle cx="88" cy="46" r="9" fill={wheel} />
          <circle cx="88" cy="46" r="3.8" fill={rim} />
        </g>
      ) : (
        <g>
          {/* Sport Car / Supercar SVJ low wedge silhouette */}
          <path d="M10 38 L22 28 L48 22 L76 23 L106 33 L110 42 L10 42 Z" fill={colorHex} stroke={dark} strokeWidth="2" />
          <polygon points="40,26 70,26 82,33 38,33" fill={glass} />
          {assetId === 'supercar_svj' && (
            <path d="M12 29 L18 22 L28 22 L24 29 Z" fill={dark} />
          )}
          <circle cx="30" cy="45" r="8.5" fill={wheel} />
          <circle cx="30" cy="45" r="3.8" fill={rim} />
          <circle cx="88" cy="45" r="8.5" fill={wheel} />
          <circle cx="88" cy="45" r="3.8" fill={rim} />
        </g>
      )}
    </svg>
  );
}
