export type VClipActionFilterCategory =
  | 'all'
  | 'walk'
  | 'run'
  | 'car'
  | 'duo'
  | 'stage'
  | 'dramatic'
  | 'oneshot';

export interface VClipActionFilterItem {
  id: string;
  label: string;
  role?: string;
  duoOnly?: boolean;
  isMoving?: boolean;
  playMode?: string;
}

export const VCLIP_ACTION_FILTER_CHIPS: readonly { id: VClipActionFilterCategory; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'walk', label: 'Jalan' },
  { id: 'run', label: 'Lari' },
  { id: 'car', label: 'Mobil' },
  { id: 'duo', label: 'Duo' },
  { id: 'stage', label: 'Panggung' },
  { id: 'dramatic', label: 'Dramatis' },
  { id: 'oneshot', label: '[SEKALI]' },
];

/**
 * Pure deterministic category filter for the Storyboard quick action selector (Roadmap #27).
 */
export function filterVClipActionsByCategory<T extends VClipActionFilterItem>(
  actions: readonly T[],
  category: VClipActionFilterCategory,
): T[] {
  if (category === 'all') return [...actions];
  return actions.filter((a) => {
    const hay = `${a.id} ${a.label}`.toLowerCase();
    switch (category) {
      case 'walk':
        return /walk|jalan|stroll|rail|beach|sand|gate/.test(hay);
      case 'run':
        return /run|lari|chase|kejar|sprint/.test(hay);
      case 'car':
        return /car|drive|mobil|nyetir|road_trip|bus|trunk|motor|bike|sepeda|tandem|train|kereta|ferry/.test(hay);
      case 'duo':
        return Boolean(a.duoOnly) || a.id.startsWith('duo_') || a.role === 'memory_duo';
      case 'stage':
        return /stage|panggung|dj|club|guitar|gitar|drum|synth|keyboard|vocal|sing|nyanyi|concert|konser|karaoke|band|eq|waveform|vinyl|studio/.test(hay);
      case 'dramatic':
        return /cry|shout|teriak|smash|banting|argue|tengkar|break|rain|hujan|kneel|lutut|drop|jatuh|tear|robek|slam|pukul|push|dorong|ring|cincin|door|pintu|firework|confetti/.test(hay);
      case 'oneshot':
        return a.playMode === 'once' || /smash|drop|tear|robek|close|tutup|open|buka|pack|kemas|climb|naik_tangga|throw|lempar|give|beri|tie|ikat|turn_off|matikan|light|nyalakan|blow|tiup|ring|cincin|push|dorong/.test(hay);
      default:
        return true;
    }
  });
}
