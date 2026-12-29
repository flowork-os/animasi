export type HighlightEventKind = 'ko' | 'explosion' | 'boss_summon' | 'parry' | 'ramming';

export interface HighlightEvent {
  id: string;
  kind: HighlightEventKind;
  timeSec: number;
  title: string;
  detail: string;
  score: number;
}

const KIND_BASE_SCORE: Record<HighlightEventKind, number> = {
  boss_summon: 98,
  parry: 92,
  explosion: 85,
  ko: 74,
  ramming: 68,
};

export function createHighlightEvent(
  id: string,
  kind: HighlightEventKind,
  timeSec: number,
  title: string,
  detail: string,
  bonusScore = 0,
): HighlightEvent {
  return {
    id,
    kind,
    timeSec: Math.max(0, Math.round(timeSec * 10) / 10),
    title,
    detail,
    score: KIND_BASE_SCORE[kind] + bonusScore,
  };
}

/**
 * Selects up to `count` (default 3) highest-scoring distinct exciting moments,
 * returned sorted chronologically so the highlight reel flows naturally.
 */
export function selectTopHighlights(
  events: readonly HighlightEvent[],
  count = 3,
): HighlightEvent[] {
  const ranked = [...events].sort((a, b) => b.score - a.score || a.timeSec - b.timeSec);
  const picked: HighlightEvent[] = [];
  for (const ev of ranked) {
    if (picked.length >= count) break;
    // Avoid clustering moments within 1.5 seconds of each other unless pool is small
    const tooClose = picked.some((p) => Math.abs(p.timeSec - ev.timeSec) < 1.5);
    if (!tooClose) picked.push(ev);
  }
  if (picked.length < Math.min(count, events.length)) {
    for (const ev of ranked) {
      if (picked.length >= count) break;
      if (!picked.some((p) => p.id === ev.id)) picked.push(ev);
    }
  }
  return picked.sort((a, b) => a.timeSec - b.timeSec);
}

export function formatTimeMmSs(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function formatHighlightReelText(
  highlights: readonly HighlightEvent[],
  sceneName: string,
): string {
  const header = `AUTO-CUT HIGHLIGHT REEL — ${sceneName}\n========================================`;
  if (highlights.length === 0) {
    return `${header}\nBelum ada momen tercatat. Mulai Mode Tempur atau Challenge lalu buka kembali Highlight Reel!`;
  }
  const lines = highlights.map(
    (h, idx) =>
      `#${idx + 1} [${formatTimeMmSs(h.timeSec)}] ${h.title} (Skor ${h.score})\n   ${h.detail}`,
  );
  const chapters = highlights
    .map((h, idx) => `${formatTimeMmSs(h.timeSec)} Momen #${idx + 1}: ${h.title}`)
    .join('\n');
  return `${header}\n\nTOP ${highlights.length} MOMEN TERBAIK:\n${lines.join('\n\n')}\n\nCHAPTER YOUTUBE:\n${chapters}\n`;
}
