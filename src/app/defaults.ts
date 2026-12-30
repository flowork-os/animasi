import { buildPresetObjects, MAP_PRESETS } from '../sim/catalog.ts';
import type { BirthdaySettings } from '../sim/studioPro.ts';
import type {
  AudioSettings,
  BrushSettings,
  HudTelemetry,
  LiveStudioSettings,
  MapPresetId,
  PanelVisibility,
  QuizState,
  SceneObject,
  SpellingSettings,
} from '../sim/types.ts';

export type RandomModeKey = 'free' | 'track' | 'spell' | 'az' | 'shapes' | 'colors' | 'quiz' | 'battle';

export const LIVE_SETTINGS_STORAGE_KEY = 'terradrive_live_settings_v1';

export const DEFAULT_TELEMETRY: HudTelemetry = {
  speedKmh: 0,
  altitudeM: 0,
  gear: 'N',
  headingDeg: 0,
  activeObjectName: '-',
  activeCategory: 'none',
  isAircraft: false,
  isCharacter: false,
  isVehicle: true,
  canEnterVehicle: null,
  canExitVehicle: null,
  isRidingVehicle: false,
  canHitchTrailer: false,
  isHitched: false,
  hoverActive: false,
  lightMode: 'off',
  turnSignal: 'none',
  brokenCount: 0,
  destructibleTotal: 0,
  gateCount: 0,
  damagePct: 0,
  playerPos: { x: 0, y: 0, z: 0 },
  playerRotY: 0,
  fps: 60,
};

export const DEFAULT_VISIBILITY: PanelVisibility = {
  header: true,
  dock: false,
  inspector: true,
  hud: true,
  controls: true,
  runPanel: true,
};

export const DEFAULT_LIVE_SETTINGS: LiveStudioSettings = {
  active: false,
  aspect: '16:9',
  autoCamera: true,
  camIntervalSec: 12,
  autoDayNight: false,
  dayCycleMin: 15,
  autoResetDestructibles: true,
  resetIntervalSec: 14,
  autoSceneRotation: false,
  sceneIntervalMin: 15,
  eduLanguage: 'bilingual',
  brandWatermark: '',
  showTitleBanner: '',
  visualTheme: 'sunny',
  antiStuck: true,
};

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  muted: false,
  masterVolume: 0.75,
  engineVolume: 0.35,
  sfxVolume: 0.65,
  ambientVolume: 0.18,
  musicVolume: 0.7,
  engineClass: 'truck',
  autoDucking: true,
  showNowPlaying: true,
  shuffleMusic: false,
  loopMusic: true,
  crossfadeSec: 1.5,
  autoPlayMusicOnRecord: true,
  safeRecordNoTts: false,
};

export const DEFAULT_BRUSH_SETTINGS: BrushSettings = {
  tool: 'none',
  radius: 8,
  strength: 0.55,
  texture: 'asphalt',
};

export const DEFAULT_SPELLING_SETTINGS: SpellingSettings = {
  active: false,
  rawInput: 'ARKA,CAVA,SHANON,BUDI',
  secondsPerLetter: 5,
  celebrateSec: 2.6,
  voiceLang: 'en',
  wordIndex: 0,
};

export const DEFAULT_QUIZ_STATE: QuizState = {
  active: false,
  score: 0,
  streak: 0,
  targetObjectId: null,
  targetKind: null,
  promptEn: '',
  promptId: '',
  targetLabel: '',
  targetColor: '#facc15',
  lastResult: null,
};

export const DEFAULT_BIRTHDAY_SETTINGS: BirthdaySettings = {
  active: false,
  childName: 'ARKA',
  vehicleColor: '#f472b6',
  cakeMessage: 'HAPPY BIRTHDAY',
  autoSpell: true,
};

export function findClearSpawnPos(
  objects: SceneObject[],
  halfExtents: { x: number; z: number },
): { x: number; z: number } {
  const baseRadius = Math.max(halfExtents.x, halfExtents.z) + 2.2;
  for (let step = 0; step < 48; step++) {
    const ang = step * 0.85;
    const dist = 6 + step * 1.65;
    const cx = Math.round(Math.cos(ang) * dist * 2) / 2;
    const cz = Math.round(Math.sin(ang) * dist * 2) / 2;
    const blocked = objects.some((o) => {
      const minClear = Math.max(o.halfExtents.x, o.halfExtents.z) * o.scale + baseRadius;
      return Math.hypot(o.position.x - cx, o.position.z - cz) < minClear * 0.72;
    });
    if (!blocked) {
      return { x: cx, z: cz };
    }
  }
  return { x: -16, z: 12 };
}

export function pickRandomPresetId(
  excludeId?: MapPresetId,
  requireMode?: RandomModeKey,
): MapPresetId {
  let candidates = MAP_PRESETS.map((p) => p.id);
  if (requireMode === 'shapes' || requireMode === 'az' || requireMode === 'quiz' || requireMode === 'battle' || requireMode === 'spell') {
    const modeMatches = candidates.filter((id) => {
      if (requireMode === 'spell') {
        return id !== 'laut' && id !== 'udara';
      }
      if (requireMode === 'battle') {
        if (id === 'laut' || id === 'udara') return false;
        return buildPresetObjects(id).some((o) => o.interaction === 'character');
      }
      const objs = buildPresetObjects(id);
      if (requireMode === 'shapes') {
        return objs.filter((o) => o.assetId === 'shape_block').length >= 2;
      }
      if (requireMode === 'az') {
        return objs.filter((o) => o.assetId === 'letter_block').length >= 2;
      }
      return objs.some(
        (o) =>
          o.assetId === 'letter_block' ||
          o.assetId === 'number_block' ||
          o.assetId === 'shape_block' ||
          o.interaction === 'animal',
      );
    });
    if (modeMatches.length > 0) candidates = modeMatches;
  }
  const pool =
    candidates.length > 1 && excludeId
      ? candidates.filter((id) => id !== excludeId)
      : candidates;
  return pool[Math.floor(Math.random() * pool.length)] ?? MAP_PRESETS[0].id;
}

export function pickRandomEligibleActor(
  list: SceneObject[],
  kind: 'any' | 'character',
): SceneObject | null {
  const pool =
    kind === 'character'
      ? list.filter((o) => o.interaction === 'character' && o.visible !== false)
      : list.filter(
          (o) =>
            (o.interaction === 'vehicle' ||
              o.interaction === 'aircraft' ||
              o.interaction === 'character') &&
            o.visible !== false,
        );
  if (pool.length === 0) return null;
  return pool[Math.floor(Math.random() * pool.length)] ?? null;
}

export function getShapeSymbol(shapeLabel: string): string {
  const symbolMap: Record<string, string> = {
    triangle: '▲',
    pyramid: '△',
    cube: '■',
    sphere: '●',
    cylinder: '▮',
    cone: '▲',
    diamond: '◆',
    star: '★',
    donut: '◎',
    heart: '♥',
  };
  return symbolMap[shapeLabel.toLowerCase()] ?? '●';
}

export {
  loadBattleSettingsFromStorage,
  loadInitialAutoView,
  loadInitialEcoMode,
  loadInitialLiveSettings,
  loadInitialStudioData,
} from './storageLoaders.ts';
