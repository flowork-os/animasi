import type {
  VClipActionManifest,
  VClipEmotionTag,
  VClipIdealDur,
  VClipSceneRole,
} from './pluginTypes.ts';
import type { VClipAction, VClipMoodPresetId } from './types.ts';
import { VCLIP_ACTIONS } from './presets.ts';

const KNOWN_ACTION_SET = new Set<string>(VCLIP_ACTIONS.map((a) => a.id));

export interface VClipSceneSlotInput {
  slotIndex: number;
  intervalSec: number;
  energy01: number;
  isChorus?: boolean;
}

export interface VClipSelectedScene {
  slotIndex: number;
  actionId: string;
  role: VClipSceneRole;
  isDuoInterlude: boolean;
  dominantEmotion: VClipEmotionTag;
  followedChain: boolean;
}

export interface VClipSceneSelectionOptions {
  seed: number;
  moodId: VClipMoodPresetId;
  cast: 'girl' | 'boy' | 'duo';
  slots: readonly VClipSceneSlotInput[];
  plugins: readonly VClipActionManifest[];
  minDuoInterludes?: number;
  maxDuoInterludeRatio?: number;
}

const MOOD_EMOTIONS: Record<VClipMoodPresetId, readonly VClipEmotionTag[]> = {
  galau_hujan: ['sad', 'longing', 'heartbroken', 'lonely', 'regretful', 'nostalgic', 'empty', 'disappointed', 'overwhelmed'],
  senja_nostalgia: ['nostalgic', 'longing', 'hopeful', 'relieved', 'grateful', 'love', 'neutral'],
  night_drive_neon: ['determined', 'excited', 'anxious', 'lonely', 'angry', 'frustrated', 'jealous', 'suspicious', 'disgust'],
  ceria_musim_semi: ['happy', 'love', 'excited', 'hopeful', 'grateful', 'proud', 'shy', 'relieved', 'awe'],
  fajar_damai: ['hopeful', 'relieved', 'grateful', 'proud', 'happy', 'nostalgic', 'neutral', 'love'],
  midnight_ballad: ['sad', 'heartbroken', 'regretful', 'lonely', 'empty', 'longing', 'disappointed', 'confused', 'anxious'],
  summer_roadtrip: ['excited', 'happy', 'hopeful', 'proud', 'determined', 'awe', 'love'],
  city_pop_90s: ['nostalgic', 'happy', 'shy', 'love', 'excited', 'relieved', 'grateful'],
};

const ROLE_ORDER: readonly VClipSceneRole[] = ['anchor', 'memory_solo', 'memory_duo', 'emotion_burst'];

const ROLE_BASE_WEIGHT: Record<VClipSceneRole, number> = {
  anchor: 0.36,
  memory_solo: 0.33,
  memory_duo: 0.19,
  emotion_burst: 0.12,
};

const ROULETTE_SHARPNESS = 1.0;
const SAME_ROLE_PENALTY = 0.28;
const USAGE_DECAY_PER_PICK = 1.65;

function hashInt(seed: number, slot: number, salt: number): number {
  let h = (seed ^ Math.imul(slot + 1, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b)) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

function durBucket(intervalSec: number): VClipIdealDur {
  if (intervalSec <= 4) return 'short';
  if (intervalSec <= 12) return 'medium';
  return 'long';
}

export function buildMoodEmotionPool(moodId: VClipMoodPresetId): readonly VClipEmotionTag[] {
  return MOOD_EMOTIONS[moodId] ?? MOOD_EMOTIONS.galau_hujan;
}

function inferRole(plugin: VClipActionManifest): VClipSceneRole {
  if (plugin.role) return plugin.role;
  if (plugin.duoOnly) return 'memory_duo';
  return 'anchor';
}

export function isStandingPostureAction(id: string): boolean {
  return /^(stand_|look_|stare_|wait_|watch_|hold_|sway_|smile_|check_|sing_|shout_)/.test(id) &&
    !/(walk|run|sit|drive|car|ride|climb|dance|rowboat|picnic|campfire|bed)/.test(id);
}

function scorePlugin(
  plugin: VClipActionManifest,
  slot: VClipSceneSlotInput,
  moodEmotions: readonly VClipEmotionTag[],
  prevId: string | null,
  usageCount: number,
  followUpSet: ReadonlySet<string>,
): number {
  if (prevId && plugin.id === prevId) return 0;
  if (plugin.maxPerSong !== undefined && usageCount >= plugin.maxPerSong) return 0;

  const pEmotions = plugin.emotions ?? ['neutral'];
  const matches = pEmotions.filter((e) => moodEmotions.includes(e)).length;
  const emotionScore = matches > 0 ? 1 + matches * 0.45 : 0.48;

  const targetEnergy = 1 + Math.max(0, Math.min(1, slot.energy01)) * 4;
  const energyScore = Math.max(0.35, 1.3 - Math.abs(targetEnergy - (plugin.energy ?? 2)) * 0.22);

  const bucket = durBucket(slot.intervalSec);
  const ideal = plugin.idealDur ?? 'medium';
  const durScore = ideal === bucket
    ? 1.45
    : (bucket === 'short' && ideal === 'long') || (bucket === 'long' && ideal === 'short')
      ? 0.52
      : 0.92;

  const usagePenalty = 1 / (1 + usageCount * USAGE_DECAY_PER_PICK);
  const chainBoost = followUpSet.has(plugin.id) ? 2.4 : 1.0;

  return emotionScore * energyScore * durScore * usagePenalty * chainBoost;
}

function pickWeighted<T>(items: readonly { value: T; weight: number }[], seed: number, slotIndex: number, salt: number): T | null {
  let total = 0;
  for (let i = 0; i < items.length; i++) total += items[i].weight;
  if (total <= 0) return null;
  let cursor = (hashInt(seed, slotIndex, salt) / 4294967296) * total;
  for (let i = 0; i < items.length; i++) {
    cursor -= items[i].weight;
    if (cursor <= 0) return items[i].value;
  }
  return items[items.length - 1].value;
}

/**
 * Pure deterministic 2-stage hierarchical 4-factor scene director:
 * 1) Weighted roulette picks role (keeps target ratios stable at any plugin count)
 * 2) Weighted roulette picks scene inside that role (ensures full catalog rotation)
 * Enforces mandatory interlude rule for memory_duo (at least 1-2 per song, never back-to-back).
 */
export function resolveSongScenePlan(opts: VClipSceneSelectionOptions): VClipSelectedScene[] {
  const { seed, moodId, slots, plugins } = opts;
  if (slots.length === 0 || plugins.length === 0) return [];

  const moodEmotions = buildMoodEmotionPool(moodId);
  const hasDuoPlugin = plugins.some((p) => inferRole(p) === 'memory_duo');
  const minDuo = hasDuoPlugin ? (opts.minDuoInterludes ?? (slots.length >= 8 ? 2 : slots.length >= 2 ? 1 : 0)) : 0;
  const maxDuoAllowed = Math.max(minDuo, Math.ceil(slots.length * (opts.maxDuoInterludeRatio ?? 0.24)));

  const byRole: Record<VClipSceneRole, VClipActionManifest[]> = {
    anchor: [], memory_solo: [], memory_duo: [], emotion_burst: [],
  };
  for (const p of plugins) byRole[inferRole(p)].push(p);

  const usage = new Map<string, number>();
  const results: VClipSelectedScene[] = [];
  let duoCount = 0;

  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    const prev = i > 0 ? results[i - 1] : null;
    const prevPlugin = prev ? plugins.find((p) => p.id === prev.actionId) : null;
    const duoDeficit = minDuo - duoCount;
    const wantsChain = Boolean(prevPlugin?.followUp?.length) && (hashInt(seed, slot.slotIndex, 701) % 100) < 50;
    const followUpSet = new Set<string>(wantsChain ? (prevPlugin?.followUp ?? []) : []);

    const mustPickDuo = hasDuoPlugin && duoDeficit > 0 && prev?.role !== 'memory_duo' && (slots.length - i) <= duoDeficit * 2;
    const eligibleRoles = mustPickDuo
      ? (['memory_duo'] as const)
      : ROLE_ORDER.filter((r) => {
          if (r === 'memory_duo' && (prev?.role === 'memory_duo' || duoCount >= maxDuoAllowed)) return false;
          return byRole[r].some((p) => scorePlugin(p, slot, moodEmotions, prev?.actionId ?? null, usage.get(p.id) ?? 0, followUpSet) > 0);
        });

    const roleWeights = eligibleRoles.map((r) => {
      let w = ROLE_BASE_WEIGHT[r];
      if (slot.isChorus || slot.energy01 >= 0.72) {
        if (r === 'emotion_burst') w *= 1.6;
        if (r === 'anchor') w *= 0.8;
      }
      if (prev?.role === r) w *= SAME_ROLE_PENALTY;
      if (wantsChain && byRole[r].some((p) => followUpSet.has(p.id))) w *= 1.5;
      return { value: r, weight: w };
    });

    const chosenRole = pickWeighted(roleWeights, seed, slot.slotIndex, 1103) ?? eligibleRoles[0];
    const standingStreak =
      (i >= 1 && isStandingPostureAction(results[i - 1].actionId) ? 1 : 0) +
      (i >= 2 && isStandingPostureAction(results[i - 1].actionId) && isStandingPostureAction(results[i - 2].actionId) ? 1 : 0);

    const roleCandidates: { value: VClipActionManifest; weight: number }[] = chosenRole
      ? byRole[chosenRole]
          .map((p) => {
            const isStand = isStandingPostureAction(p.id);
            const postureMul = isStand && standingStreak >= 2 ? 0 : isStand && standingStreak === 1 ? 0.35 : 1.0;
            return {
              value: p,
              weight: Math.pow(scorePlugin(p, slot, moodEmotions, prev?.actionId ?? null, usage.get(p.id) ?? 0, followUpSet), ROULETTE_SHARPNESS) * postureMul,
            };
          })
          .filter((x) => x.weight > 0)
      : [];

    let best: VClipActionManifest | null = pickWeighted(roleCandidates, seed, slot.slotIndex, 1301);
    if (!best) {
      const fallback = plugins.filter((p) => p.id !== prev?.actionId && (inferRole(p) !== 'memory_duo' || prev?.role !== 'memory_duo'));
      const pool = fallback.length > 0 ? fallback : plugins;
      best = pool[hashInt(seed, slot.slotIndex, 919) % pool.length];
    }

    const role = inferRole(best);
    if (role === 'memory_duo') duoCount++;
    usage.set(best.id, (usage.get(best.id) ?? 0) + 1);

    const dominantEmotion: VClipEmotionTag =
      best.emotions?.find((e) => moodEmotions.includes(e)) ?? best.emotions?.[0] ?? moodEmotions[0] ?? 'neutral';

    results.push({
      slotIndex: slot.slotIndex,
      actionId: best.id,
      role,
      isDuoInterlude: role === 'memory_duo' && opts.cast !== 'duo',
      dominantEmotion,
      followedChain: wantsChain && followUpSet.has(best.id),
    });
  }

  return results;
}

export function summarizeSceneRoleDistribution(plan: readonly VClipSelectedScene[]): Record<VClipSceneRole, number> {
  const counts: Record<VClipSceneRole, number> = { anchor: 0, memory_solo: 0, memory_duo: 0, emotion_burst: 0 };
  for (const s of plan) counts[s.role] = (counts[s.role] ?? 0) + 1;
  return counts;
}

export function extractRoleSequence(plan: readonly VClipSelectedScene[]): string {
  const code: Record<VClipSceneRole, string> = { anchor: 'A', memory_solo: 'S', memory_duo: 'D', emotion_burst: 'E' };
  return plan.slice(0, 12).map((s) => code[s.role]).join('');
}

export function isKnownVClipAction(id: string): id is VClipAction {
  return KNOWN_ACTION_SET.has(id);
}
