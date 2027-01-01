import type {
  VClipActionManifest,
  VClipEmotionTag,
  VClipIdealDur,
  VClipSceneRole,
} from './pluginTypes.ts';
import type { VClipAction, VClipMoodPresetId } from './types.ts';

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
  galau_hujan: ['sad', 'longing', 'heartbroken', 'lonely', 'regretful', 'nostalgic', 'empty'],
  senja_nostalgia: ['nostalgic', 'longing', 'hopeful', 'relieved', 'love', 'neutral'],
  night_drive_neon: ['determined', 'excited', 'anxious', 'lonely', 'angry', 'hopeful'],
  ceria_musim_semi: ['happy', 'love', 'excited', 'hopeful', 'shy', 'relieved', 'awe'],
};

const ROLE_BASE_WEIGHT: Record<VClipSceneRole, number> = {
  anchor: 0.40,
  memory_solo: 0.28,
  memory_duo: 0.18,
  emotion_burst: 0.14,
};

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

function scorePlugin(
  plugin: VClipActionManifest,
  slot: VClipSceneSlotInput,
  moodEmotions: readonly VClipEmotionTag[],
  prevRole: VClipSceneRole | null,
  prevId: string | null,
  usageCount: number,
  duoCount: number,
  maxDuoAllowed: number,
  followUpSet: ReadonlySet<string>,
  seed: number,
  indexSalt: number,
): number {
  const role = inferRole(plugin);
  // Hard rules: never repeat the exact same scene back-to-back, never exceed maxPerSong
  if (prevId && plugin.id === prevId) return 0;
  if (plugin.maxPerSong !== undefined && usageCount >= plugin.maxPerSong) return 0;
  // Mandatory interlude rule: never put 2 memory_duo scenes back-to-back
  if (role === 'memory_duo' && (prevRole === 'memory_duo' || duoCount >= maxDuoAllowed)) return 0;

  // 1) Emotion match
  const pEmotions = plugin.emotions ?? ['neutral'];
  const matches = pEmotions.filter((e) => moodEmotions.includes(e)).length;
  const emotionScore = matches > 0 ? 1 + matches * 0.45 : 0.48;

  // 2) Energy match (1..5 mapped vs 0..1)
  const targetEnergy = 1 + Math.max(0, Math.min(1, slot.energy01)) * 4;
  const pEnergy = plugin.energy ?? 2;
  const energyDiff = Math.abs(targetEnergy - pEnergy);
  const energyScore = Math.max(0.35, 1.3 - energyDiff * 0.22);

  // 3) Slot duration fit (4s favors short bursts; 16-24s favors narrative scenes)
  const bucket = durBucket(slot.intervalSec);
  const ideal = plugin.idealDur ?? 'medium';
  const durScore = ideal === bucket
    ? 1.45
    : (bucket === 'short' && ideal === 'long') || (bucket === 'long' && ideal === 'short')
      ? 0.52
      : 0.92;

  // 4) Role target weight (chorus boosts emotion_burst, suppresses excess repeats)
  let roleWeight = ROLE_BASE_WEIGHT[role];
  if (slot.isChorus || slot.energy01 >= 0.72) {
    if (role === 'emotion_burst') roleWeight *= 2.4;
    if (role === 'anchor') roleWeight *= 0.78;
  }

  // 5) Anti-repeat penalty + soft usage decay + mini-chain followUp boost
  const sameRolePenalty = prevRole === role ? 0.28 : 1.0;
  const usagePenalty = 1 / (1 + usageCount * 0.55);
  const chainBoost = followUpSet.has(plugin.id) ? 2.15 : 1.0;

  // Subtle deterministic jitter so songs with identical mood still diverge naturally
  const jitter = 0.85 + (hashInt(seed, slot.slotIndex, indexSalt) % 300) / 1000;

  return emotionScore * energyScore * durScore * roleWeight * sameRolePenalty * usagePenalty * chainBoost * jitter;
}

/**
 * Pure deterministic 4-factor scene director:
 * skor = kecocokan_emosi × kecocokan_energi × kecocokan_durasi_slot × penalti_anti_ulang
 * Enforces mandatory interlude rule for memory_duo (at least 1 per song, never back-to-back).
 */
export function resolveSongScenePlan(opts: VClipSceneSelectionOptions): VClipSelectedScene[] {
  const { seed, moodId, slots, plugins } = opts;
  if (slots.length === 0 || plugins.length === 0) return [];

  const moodEmotions = buildMoodEmotionPool(moodId);
  const hasDuoPlugin = plugins.some((p) => inferRole(p) === 'memory_duo');
  const minDuo = hasDuoPlugin
    ? (opts.minDuoInterludes ?? (slots.length >= 8 ? 2 : slots.length >= 2 ? 1 : 0))
    : 0;
  const maxDuoRatio = opts.maxDuoInterludeRatio ?? 0.28;
  const maxDuoAllowed = Math.max(minDuo, Math.ceil(slots.length * maxDuoRatio));

  const usage = new Map<string, number>();
  const results: VClipSelectedScene[] = [];
  let duoCount = 0;

  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    const prev = i > 0 ? results[i - 1] : null;
    const prevPlugin = prev ? plugins.find((p) => p.id === prev.actionId) : null;
    const remainingSlots = slots.length - i;
    const duoDeficit = minDuo - duoCount;

    // Decide deterministically (~50% chance) whether this slot honors previous scene's followUp chain
    const wantsChain = Boolean(prevPlugin?.followUp?.length) && (hashInt(seed, slot.slotIndex, 701) % 100) < 50;
    const followUpSet = new Set<string>(wantsChain ? (prevPlugin?.followUp ?? []) : []);

    // Mandatory interlude guarantee: force a memory_duo slot if nearing the end without enough interludes
    const mustPickDuo =
      hasDuoPlugin &&
      duoDeficit > 0 &&
      prev?.role !== 'memory_duo' &&
      remainingSlots <= duoDeficit * 2;

    const candidates = mustPickDuo
      ? plugins.filter((p) => inferRole(p) === 'memory_duo' && p.id !== prev?.actionId)
      : plugins;

    let best: VClipActionManifest | null = null;
    let bestScore = -1;
    for (let j = 0; j < candidates.length; j++) {
      const p = candidates[j];
      const s = scorePlugin(
        p, slot, moodEmotions,
        prev?.role ?? null, prev?.actionId ?? null,
        usage.get(p.id) ?? 0, duoCount,
        mustPickDuo ? maxDuoAllowed + 2 : maxDuoAllowed,
        followUpSet, seed, 31 + j * 17,
      );
      if (s > bestScore) { bestScore = s; best = p; }
    }

    // Safe fallback if hard constraints emptied the pool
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
  return [
    'walk_normal', 'walk_sad', 'run_dramatic', 'sit_bench', 'sit_think',
    'look_sky', 'sway_sing', 'drive_cruise', 'car_window_view', 'duo_walk', 'duo_apart',
    'write_letter', 'read_letter', 'window_rain', 'pick_flower', 'sip_coffee',
    'smash_guitar', 'shout_sky', 'drop_umbrella', 'pack_suitcase', 'stretch_sunrise',
    'duo_argue', 'duo_back_to_back', 'duo_walk_away', 'duo_wave_goodbye',
    'duo_umbrella', 'duo_hold_hands', 'duo_cinema', 'duo_horse_ride', 'duo_hug', 'duo_motor_ride',
    'release_lantern', 'throw_stone', 'hug_knees', 'play_guitar_solo', 'paper_plane',
    'duo_campfire', 'duo_slow_dance', 'duo_give_flower', 'duo_stargaze', 'duo_make_up',
  ].includes(id);
}
