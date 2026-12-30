import type { BattleSettings } from '../../sim/battle.ts';

interface ToggleDef {
  label: string;
  title?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  borderClass: string;
  textClass: string;
  accentClass: string;
  small?: boolean;
}

function ToggleChip({ def }: { def: ToggleDef }) {
  return (
    <label
      className={`flex items-center justify-center ${def.small ? 'gap-0.5 px-0.5 text-[8.5px]' : 'gap-1 px-1 text-[9px]'} py-1 rounded bg-slate-900/80 border ${def.borderClass} font-bold ${def.textClass} cursor-pointer`}
      title={def.title}
    >
      <input
        type="checkbox"
        checked={def.checked}
        onChange={(e) => def.onChange(e.target.checked)}
        className={`${def.accentClass} ${def.small ? 'w-2.5 h-2.5' : 'w-3 h-3'} cursor-pointer`}
      />
      <span>{def.label}</span>
    </label>
  );
}

export function BattleAdvancedToggles({
  battle,
  onUpdate,
}: {
  battle: BattleSettings;
  onUpdate: (patch: Partial<BattleSettings>) => void;
}) {
  const row1: ToggleDef[] = [
    { label: 'Cam', title: 'Auto-Director acak: Fokus 5–12 detik / Auto Discover 2–4 detik', checked: Boolean(battle.autoDirector), onChange: (v) => onUpdate({ autoDirector: v }), borderClass: 'border-violet-500/35', textClass: 'text-violet-200', accentClass: 'accent-violet-400', small: true },
    { label: 'Wave', title: 'Gelombang Musuh (Wave 1 -> 2 -> Boss)', checked: Boolean(battle.waveMode), onChange: (v) => onUpdate({ waveMode: v, waveNumber: 1 }), borderClass: 'border-cyan-500/35', textClass: 'text-cyan-200', accentClass: 'accent-cyan-400', small: true },
    { label: 'Slow', title: 'Slow-Mo Kill-Cam saat KO dramatis', checked: battle.killCamSlowMo !== false, onChange: (v) => onUpdate({ killCamSlowMo: v }), borderClass: 'border-rose-500/35', textClass: 'text-rose-200', accentClass: 'accent-rose-400', small: true },
    { label: 'Tong', title: 'Barikade cover & tong merah peledak berantai', checked: battle.spawnCoverProps !== false, onChange: (v) => onUpdate({ spawnCoverProps: v }), borderClass: 'border-orange-500/35', textClass: 'text-orange-200', accentClass: 'accent-orange-400', small: true },
  ];

  const row2: ToggleDef[] = [
    { label: 'Drop', title: 'Air Drop parasut jatuh dari langit (heal + upgrade senjata)', checked: battle.airDrops !== false, onChange: (v) => onUpdate({ airDrops: v }), borderClass: 'border-sky-500/35', textClass: 'text-sky-200', accentClass: 'accent-sky-400', small: true },
    { label: 'Meteor', title: 'Hujan meteor / airstrike acak dengan lingkaran peringatan merah', checked: battle.airstrikeMode !== false, onChange: (v) => onUpdate({ airstrikeMode: v }), borderClass: 'border-red-500/35', textClass: 'text-red-200', accentClass: 'accent-red-400', small: true },
    { label: 'Mental', title: 'Efek mental / ragdoll melayang berputar saat musuh KO', checked: battle.ragdollKo !== false, onChange: (v) => onUpdate({ ragdollKo: v }), borderClass: 'border-amber-500/35', textClass: 'text-amber-200', accentClass: 'accent-amber-400', small: true },
    { label: 'Hook', title: 'Hook ledakan otomatis di detik ke-0 saat perang mulai', checked: battle.openingHook !== false, onChange: (v) => onUpdate({ openingHook: v }), borderClass: 'border-fuchsia-500/35', textClass: 'text-fuchsia-200', accentClass: 'accent-fuchsia-400', small: true },
  ];

  const row3: ToggleDef[] = [
    { label: 'Telegraph', title: 'Pola serangan bahaya Boss (ground slam & sweep lane) di tanah', checked: battle.bossTelegraphs !== false, onChange: (v) => onUpdate({ bossTelegraphs: v }), borderClass: 'border-rose-500/35', textClass: 'text-rose-200', accentClass: 'accent-rose-400', small: true },
    { label: 'Cover HP', title: 'Barikade cover bisa retak & hancur saat ditembak / meledak', checked: battle.destructibleCover !== false, onChange: (v) => onUpdate({ destructibleCover: v }), borderClass: 'border-amber-500/35', textClass: 'text-amber-200', accentClass: 'accent-amber-400', small: true },
    { label: 'Evolve', title: 'Combo Multiplier & Weapon Evolution otomatis saat KO beruntun', checked: battle.comboEvolution !== false, onChange: (v) => onUpdate({ comboEvolution: v }), borderClass: 'border-emerald-500/35', textClass: 'text-emerald-200', accentClass: 'accent-emerald-400', small: true },
  ];

  const row4: ToggleDef[] = [
    { label: 'Roblox', checked: battle.targetRoblox, onChange: (v) => onUpdate({ targetRoblox: v }), borderClass: 'border-slate-700/60', textClass: 'text-slate-200', accentClass: 'accent-rose-500' },
    { label: 'Monster', checked: battle.targetMonsters, onChange: (v) => onUpdate({ targetMonsters: v }), borderClass: 'border-slate-700/60', textClass: 'text-orange-200', accentClass: 'accent-orange-500' },
    { label: 'Gank', checked: battle.targetGanks, onChange: (v) => onUpdate({ targetGanks: v }), borderClass: 'border-slate-700/60', textClass: 'text-amber-200', accentClass: 'accent-amber-400' },
    { label: 'Mobil', checked: battle.targetCars, onChange: (v) => onUpdate({ targetCars: v }), borderClass: 'border-slate-700/60', textClass: 'text-slate-200', accentClass: 'accent-amber-500' },
    { label: 'Balas', checked: battle.mutualFire, onChange: (v) => onUpdate({ mutualFire: v }), borderClass: 'border-slate-700/60', textClass: 'text-sky-200', accentClass: 'accent-sky-500' },
    { label: 'Sebar', title: 'Sebarkan pasukan di seluruh luas map', checked: battle.wideSpread, onChange: (v) => onUpdate({ wideSpread: v }), borderClass: 'border-emerald-500/40', textClass: 'text-emerald-200', accentClass: 'accent-emerald-500' },
  ];

  return (
    <div className="space-y-1.5 p-1.5 rounded bg-slate-950/55 border border-slate-700/45">
      <div className="grid grid-cols-4 gap-1">{row1.map((d) => <ToggleChip key={d.label} def={d} />)}</div>
      <div className="grid grid-cols-4 gap-1">{row2.map((d) => <ToggleChip key={d.label} def={d} />)}</div>
      <div className="grid grid-cols-3 gap-1">{row3.map((d) => <ToggleChip key={d.label} def={d} />)}</div>
      <div className="grid grid-cols-3 gap-1">{row4.map((d) => <ToggleChip key={d.label} def={d} />)}</div>
    </div>
  );
}
