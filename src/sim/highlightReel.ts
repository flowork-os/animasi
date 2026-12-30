export type HighlightEventKind =
  | 'ko'
  | 'boss_ko'
  | 'boss_summon'
  | 'parry'
  | 'ramming'
  | 'streak'
  | 'explosion'
  | 'jump'
  | 'crash'
  | 'edu_correct'
  | 'finale';

export interface HighlightEvent {
  id: string;
  kind: HighlightEventKind;
  label: string;
  title?: string;
  detail?: string;
  timeSec: number;
  score: number;
  actorName?: string;
}

const KIND_SCORE: Record<HighlightEventKind, number> = {
  boss_ko: 100,
  boss_summon: 85,
  ko: 75,
  parry: 70,
  ramming: 65,
  streak: 80,
  finale: 90,
  explosion: 60,
  crash: 55,
  jump: 45,
  edu_correct: 50,
};

export function createHighlightEvent(
  idOrKind: string,
  kindOrTime: HighlightEventKind | number,
  timeOrLabel: number | string,
  labelOrActor?: string,
  detailOrScore?: string | number,
): HighlightEvent {
  if (typeof kindOrTime === 'string' && typeof timeOrLabel === 'number') {
    const kind = kindOrTime;
    const title = labelOrActor ?? kind;
    const detail = typeof detailOrScore === 'string' ? detailOrScore : undefined;
    return {
      id: idOrKind,
      kind,
      label: title,
      title,
      detail,
      timeSec: Math.max(0, timeOrLabel),
      score: KIND_SCORE[kind] ?? 40,
      actorName: detail,
    };
  }
  const kind = idOrKind as HighlightEventKind;
  const timeSec = typeof kindOrTime === 'number' ? kindOrTime : 0;
  const label = String(timeOrLabel ?? kind);
  const actorName = labelOrActor;
  const scoreOverride = typeof detailOrScore === 'number' ? detailOrScore : undefined;
  return {
    id: `hl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    kind,
    label,
    title: label,
    timeSec: Math.max(0, timeSec),
    score: scoreOverride ?? KIND_SCORE[kind] ?? 40,
    actorName,
  };
}

export function formatTimeMmSs(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function selectTopHighlights(events: readonly HighlightEvent[], maxCount = 6): HighlightEvent[] {
  return [...events]
    .sort((a, b) => b.score - a.score || a.timeSec - b.timeSec)
    .slice(0, maxCount)
    .sort((a, b) => a.timeSec - b.timeSec);
}

export function formatHighlightReelText(events: readonly HighlightEvent[], sceneName?: string): string {
  if (events.length === 0) return 'Belum ada momen highlight yang tercatat.';
  const header = sceneName ? `HIGHLIGHT REEL — ${sceneName}\n` : '';
  return header + events
    .map((e, i) => `${i + 1}. [${formatTimeMmSs(e.timeSec)}] ${e.label}${e.actorName ? ` (${e.actorName})` : ''}`)
    .join('\n');
}
