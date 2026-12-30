import {
  buildPresetObjects,
  createSceneObjectFromCatalog,
  DEFAULT_VISUAL_SETTINGS,
  getPreset,
  TIME_OF_DAY_PRESETS,
} from '../sim/catalog.ts';
import { createTerrainForPreset } from '../sim/physics.ts';
import { ECO_MODE_STORAGE_KEY } from '../sim/edu.ts';
import { loadAutosave } from '../sim/storage.ts';
import {
  clampRecordDurationSec,
  DEFAULT_BATTLE_SETTINGS,
  DEFAULT_HERO_USERNAME,
  type BattleSettings,
} from '../sim/battle.ts';
import type { AutoViewMode } from '../components/RunPanel.tsx';
import type { LiveStudioSettings } from '../sim/types.ts';
import {
  DEFAULT_LIVE_SETTINGS,
  LIVE_SETTINGS_STORAGE_KEY,
  pickRandomPresetId,
} from './defaults.ts';

export function loadInitialStudioData() {
  const saved = loadAutosave();
  if (saved) {
    const pid = saved.terrain.presetId;
    const isWaterOrAir = pid === 'laut' || pid === 'udara';
    const objs = [...saved.objects];
    if (!isWaterOrAir) {
      if (!objs.some((o) => o.assetId === 'mud_puddle')) {
        const mp = createSceneObjectFromCatalog('mud_puddle', { x: 0, y: 0, z: -7 });
        if (mp) objs.push({ ...mp, id: 'auto_mud_puddle', name: 'Jalan Becek', rotationY: 0 });
      }
      if (!objs.some((o) => o.assetId === 'foam_car_wash')) {
        const fw = createSceneObjectFromCatalog('foam_car_wash', { x: 0, y: 0, z: -28 });
        if (fw) objs.push({ ...fw, id: 'auto_foam_car_wash', name: 'Cuci Mobil Berbusa', rotationY: 0 });
      }
    }
    return { ...saved, objects: objs };
  }
  const initialPresetId = pickRandomPresetId();
  const initialPreset = getPreset(initialPresetId);
  const initialVisual = initialPreset.defaultTimeOfDay
    ? {
        ...DEFAULT_VISUAL_SETTINGS,
        timeOfDay: initialPreset.defaultTimeOfDay,
        ...TIME_OF_DAY_PRESETS[initialPreset.defaultTimeOfDay],
      }
    : DEFAULT_VISUAL_SETTINGS;
  return {
    name: initialPreset.name,
    terrain: createTerrainForPreset(initialPresetId),
    visual: initialVisual,
    objects: buildPresetObjects(initialPresetId),
    runSpeed: 12,
  };
}

export function loadInitialLiveSettings(): LiveStudioSettings {
  try {
    const raw = localStorage.getItem(LIVE_SETTINGS_STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_LIVE_SETTINGS, ...(JSON.parse(raw) as Partial<LiveStudioSettings>), active: false };
    }
  } catch {
    // ignore
  }
  return DEFAULT_LIVE_SETTINGS;
}

export function loadBattleSettingsFromStorage(): BattleSettings {
  try {
    const savedName = window.localStorage.getItem('flow_battle_username_v1');
    const savedDur = window.localStorage.getItem('flow_battle_rec_dur_v1');
    const savedLoop = window.localStorage.getItem('flow_battle_rec_loop_v1') === '1';
    const savedFmtRaw = window.localStorage.getItem('flow_battle_rec_fmt_v1');
    const savedFmt = savedFmtRaw === 'webm' ? 'webm' : 'mp4';
    const savedAspectRaw = window.localStorage.getItem('flow_battle_rec_aspect_v1');
    const savedAspect: '9:16' | '16:9' = savedAspectRaw === '16:9' ? '16:9' : '9:16';
    const savedAutoDl = window.localStorage.getItem('flow_battle_auto_dl_v1');
    return {
      ...DEFAULT_BATTLE_SETTINGS,
      heroUsername:
        savedName && savedName.trim().length > 0
          ? savedName.slice(0, 16)
          : DEFAULT_HERO_USERNAME,
      recordAspect: savedAspect,
      recordDurationSec: savedDur
        ? clampRecordDurationSec(Number(savedDur), savedAspect)
        : savedAspect === '16:9'
          ? 300
          : 59,
      recordLoop: savedLoop,
      recordFormat: savedFmt,
      autoDownload: savedAutoDl === null ? true : savedAutoDl === '1',
    };
  } catch {
    return DEFAULT_BATTLE_SETTINGS;
  }
}

export function loadInitialEcoMode(): boolean {
  try {
    return localStorage.getItem(ECO_MODE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function loadInitialAutoView(): AutoViewMode {
  try {
    const raw = localStorage.getItem('flow_studio_auto_view_v1');
    if (raw === 'wide' || raw === 'top' || raw === 'follow' || raw === 'zone') return raw;
  } catch {
    // ignore storage errors
  }
  return 'follow';
}
