import type { SceneSegmentContextInput } from './types.ts';

export interface AllocatedSceneSlot {
  seg: SceneSegmentContextInput;
  t: number;
}

function buildSegmentRatios(count: number, rng: () => number): number[] {
  if (count <= 0) return [];
  if (count === 1) return [0.4 + rng() * 0.2];
  if (count === 2) return [0.24 + rng() * 0.08, 0.68 + rng() * 0.08];
  const low = 0.08;
  const high = 0.92;
  const step = (high - low) / (count - 1);
  const jitterMax = Math.min(0.02, step * 0.1);
  const ratios: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const base = low + i * step;
    ratios.push(Math.max(0.06, Math.min(0.94, base + (rng() - 0.5) * 2 * jitterMax)));
  }
  return ratios;
}

/**
 * Distributes `desiredCount` scene slots evenly across `segments` with jitter
 * so every completed scene fits cleanly on both long (A-Z) and short (Shape Tour) routes.
 */
export function allocateSceneSlots(
  segments: readonly SceneSegmentContextInput[],
  desiredCount: number,
  minGapM: number,
  rng: () => number,
): AllocatedSceneSlot[] {
  if (segments.length === 0 || desiredCount <= 0) return [];

  const ordered = [...segments].sort((a, b) => a.startDist - b.startDist);
  const slots: AllocatedSceneSlot[] = [];

  if (ordered.length >= desiredCount) {
    // Pick desiredCount distinct segments spread evenly across the route, with slight seeded jitter
    const step = ordered.length / desiredCount;
    const used = new Set<number>();
    const chosen: SceneSegmentContextInput[] = [];

    for (let i = 0; i < desiredCount; i += 1) {
      const start = Math.floor(i * step);
      const end = Math.min(ordered.length - 1, Math.max(start, Math.floor((i + 1) * step) - 1));
      const span = end - start + 1;
      const offset = span > 1 ? Math.floor(rng() * span) : 0;
      let idx = start + offset;
      // Avoid duplicate or tightly bunched segment picks if neighbors are available
      if (used.has(idx)) {
        for (let k = start; k <= end; k += 1) {
          if (!used.has(k)) { idx = k; break; }
        }
      }
      if (used.has(idx)) {
        const freeIdx = ordered.findIndex((_, candidate) => !used.has(candidate));
        if (freeIdx >= 0) idx = freeIdx;
      }
      used.add(idx);
      chosen.push(ordered[idx]);
    }

    chosen.sort((a, b) => a.startDist - b.startDist);
    let lastDist = -999;
    for (const seg of chosen) {
      let t = 0.4 + rng() * 0.2;
      const candDist = seg.startDist + seg.len * t;
      if (candDist - lastDist < minGapM && seg.len > 12) {
        t = Math.max(t, Math.min(0.84, (lastDist + minGapM - seg.startDist) / seg.len));
      }
      slots.push({ seg, t });
      lastDist = seg.startDist + seg.len * t;
    }
    return slots;
  }

  // Fewer segments than desired scenes (e.g. 10 Shape Tour segments for 13 scenes):
  // Give every segment 1 slot first, then assign extras to whichever segment retains the widest gap.
  const counts = ordered.map(() => 1);
  let remaining = desiredCount - ordered.length;
  while (remaining > 0) {
    let bestIdx = 0;
    let bestSpacing = -1;
    for (let i = 0; i < ordered.length; i += 1) {
      const spacing = ordered[i].len / (counts[i] + 1) + rng() * 0.5;
      if (spacing > bestSpacing) {
        bestSpacing = spacing;
        bestIdx = i;
      }
    }
    counts[bestIdx] += 1;
    remaining -= 1;
  }

  for (let i = 0; i < ordered.length; i += 1) {
    const seg = ordered[i];
    const ratios = buildSegmentRatios(counts[i], rng);
    for (const t of ratios) {
      slots.push({ seg, t });
    }
  }

  slots.sort((a, b) => (a.seg.startDist + a.seg.len * a.t) - (b.seg.startDist + b.seg.len * b.t));
  const safeGap = Math.min(22, minGapM);
  for (let i = 1; i < slots.length; i += 1) {
    const prevD = slots[i - 1].seg.startDist + slots[i - 1].seg.len * slots[i - 1].t;
    const curr = slots[i];
    const currD = curr.seg.startDist + curr.seg.len * curr.t;
    if (currD - prevD < safeGap && curr.seg.len > 10) {
      curr.t = Math.min(0.95, Math.max(curr.t, (prevD + safeGap - curr.seg.startDist) / curr.seg.len));
    }
  }
  return slots;
}
