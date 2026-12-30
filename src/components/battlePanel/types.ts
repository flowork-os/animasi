import type {
  BattleCameraPreset,
  BattleMode,
  BattleRecordAspect,
  BattleSettings,
  BattleZoneId,
} from '../../sim/battle.ts';
import type { RecordResolution } from '../../sim/types.ts';

export interface BattleControlsProps {
  isMainRoblox: boolean;
  canBattleHero?: boolean;
  battle: BattleSettings;
  rivalCountInScene: number;
  monsterCountInScene?: number;
  gankCountInScene?: number;
  onUpdate: (patch: Partial<BattleSettings>) => void;
  onStartBattle: () => void;
  onStopBattle: () => void;
  onUseRobloxHero: () => void;
  onUseNinjaHero?: () => void;
  onSpawnRival: () => void;
  onSpawnMonster?: () => void;
  onSpawnGank?: () => void;
  onShuffleZone?: (zoneOverride?: BattleZoneId) => void;
  onOneClickShort?: () => void;
  onStartBatchShorts?: () => void;
  onStopBatchShorts?: () => void;
  batchStatus?: { running: boolean; index: number; total: number };
  recordResolution?: RecordResolution;
  onChangeRecordResolution?: (res: RecordResolution) => void;
  recordAspect?: BattleRecordAspect;
  onChangeRecordAspect?: (aspect: BattleRecordAspect) => void;
  onOpenAudioPanel?: () => void;
  lockedControlMode?: 'auto' | 'manual';
  hideCameraStrip?: boolean;
}

export const BATTLE_MODES: Array<{ id: BattleMode; label: string; title: string }> = [
  { id: 'ffa', label: 'FFA', title: 'Free-for-All: semua saling serang' },
  { id: 'team', label: 'Team', title: 'Team War: Hero + sekutu vs Monster & Gank' },
  { id: 'boss', label: 'Boss', title: '1 vs Boss: duel melawan Boss Monster Raksasa' },
  { id: 'chase', label: 'Chase', title: 'Kejar-kejaran: Hero lari keliling map dikejar Boss & Gank Motor' },
  { id: 'derby', label: 'Derby', title: 'Demolition Derby: tabrakan & tembak dalam ring listrik mengecil' },
  { id: 'koth', label: 'Zone', title: 'Capture Zone: rebut zona cahaya untuk poin, heal & rotasi' },
];

export const CAMERA_PRESETS: Array<{ id: BattleCameraPreset; label: string; title: string }> = [
  { id: 'wide', label: 'Luas', title: 'Kamera panorama luas di zona pertempuran' },
  { id: 'top', label: 'Peta', title: 'Kamera dari atas melihat seluruh map' },
  { id: 'follow', label: 'Ikuti', title: 'Kamera mengikuti hero dari dekat' },
  { id: 'sniper', label: 'Sniper', title: 'Mode bidik Sniper jarak jauh' },
];
