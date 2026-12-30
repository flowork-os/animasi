import { isAdCampaignActive, type AdModeKey } from '../adPlatform.ts';
import {
  DEFAULT_EMPTY_WASH_AD_ITEM,
  MAX_COPIES_PER_AD,
  MAX_TOTAL_AD_BILLBOARDS,
  PSYCH_BASE_MIN_SPACING_M,
  PSYCH_EDU_BREATHING_MULT,
  PSYCH_HARD_FLOOR_SPACING_M,
  QUIZ_MIN_BILLBOARD_FLOOR_M,
  QUIZ_MIN_BILLBOARD_SPACING_M,
} from './constants.ts';
import type {
  AdBillboardInstance,
  AdBillboardItem,
  AdBillboardsConfig,
  EduBrandingZone,
} from './types.ts';

export function computeQuizMinBillboardSpacing(terrainSize: number): number {
  return Math.round(
    Math.max(QUIZ_MIN_BILLBOARD_FLOOR_M, Math.min(QUIZ_MIN_BILLBOARD_SPACING_M, terrainSize * 0.165)),
  );
}

export function isInsideBrandingZone(
  x: number,
  z: number,
  zones?: ReadonlyArray<EduBrandingZone>,
): boolean {
  if (!zones || zones.length === 0) return false;
  for (const zone of zones) {
    if (Math.hypot(x - zone.x, z - zone.z) < zone.radius) return true;
  }
  return false;
}

export function computePsychMinBillboardSpacing(terrainSize: number, isEduMode = false): number {
  const scaled =
    terrainSize < 300
      ? Math.max(PSYCH_HARD_FLOOR_SPACING_M, terrainSize * 0.24)
      : Math.max(PSYCH_BASE_MIN_SPACING_M, Math.min(138, terrainSize * 0.165));
  return Math.round(scaled * (isEduMode ? PSYCH_EDU_BREATHING_MULT : 1));
}

/**
 * Expands configured ad items into physical billboard instances.
 * Strictly 1 physical billboard = 1 fixed ad (no rotation/carousel).
 */
export function expandAdInstances(config: AdBillboardsConfig): AdBillboardInstance[] {
  if (!config.enabled || config.items.length === 0) return [];
  const out: AdBillboardInstance[] = [];
  for (const item of config.items) {
    const copies = Math.max(1, Math.min(MAX_COPIES_PER_AD, Math.round(item.copies || 1)));
    for (let c = 0; c < copies; c++) {
      if (out.length >= MAX_TOTAL_AD_BILLBOARDS) return out;
      out.push({
        instanceId: `${item.id}__${c}`,
        copyIndex: c,
        item,
      });
    }
  }
  return out;
}

export function countTotalAdInstances(config: Pick<AdBillboardsConfig, 'items'>): number {
  let total = 0;
  for (const it of config.items) {
    total += Math.max(1, Math.min(MAX_COPIES_PER_AD, Math.round(it.copies || 1)));
  }
  return Math.min(MAX_TOTAL_AD_BILLBOARDS, total);
}

export function interleaveAdInstancesByItem(
  instances: ReadonlyArray<AdBillboardInstance>,
): AdBillboardInstance[] {
  if (instances.length <= 1) return instances.slice();
  const buckets = new Map<string, AdBillboardInstance[]>();
  const order: string[] = [];
  for (const inst of instances) {
    let bucket = buckets.get(inst.item.id);
    if (!bucket) {
      bucket = [];
      buckets.set(inst.item.id, bucket);
      order.push(inst.item.id);
    }
    bucket.push(inst);
  }
  const out: AdBillboardInstance[] = [];
  let round = 0;
  let added = true;
  while (added) {
    added = false;
    for (const id of order) {
      const bucket = buckets.get(id)!;
      if (round < bucket.length) {
        out.push(bucket[round]);
        added = true;
      }
    }
    round += 1;
  }
  return out;
}

export function buildAdPoolOrDefault(
  config: AdBillboardsConfig,
  activeMode?: AdModeKey,
  nowMs = Date.now(),
): {
  uniqueItems: AdBillboardItem[];
  pool: AdBillboardInstance[];
  uniquePool: AdBillboardInstance[];
} {
  const activeItems = config.items.filter((it) => isAdCampaignActive(it, nowMs, activeMode));
  if (activeItems.length === 0) {
    const defInst: AdBillboardInstance = {
      instanceId: `${DEFAULT_EMPTY_WASH_AD_ITEM.id}__0`,
      copyIndex: 0,
      item: DEFAULT_EMPTY_WASH_AD_ITEM,
    };
    return {
      uniqueItems: [DEFAULT_EMPTY_WASH_AD_ITEM],
      pool: [defInst],
      uniquePool: [defInst],
    };
  }
  const uniquePool: AdBillboardInstance[] = activeItems.map((item) => ({
    instanceId: `${item.id}__0`,
    copyIndex: 0,
    item,
  }));
  const filteredCfg: AdBillboardsConfig = { ...config, items: activeItems };
  return {
    uniqueItems: activeItems,
    pool: interleaveAdInstancesByItem(expandAdInstances(filteredCfg)),
    uniquePool,
  };
}
