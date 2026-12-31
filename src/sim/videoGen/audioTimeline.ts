import type { EpisodeLang } from '../eduAutoDirector.ts';
import type { TourMomentEvent } from '../tourMoments/defs.ts';
import type { AudioCueEvent, DuckWindow } from './types.ts';

function normalizeAssetKey(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9_]+/g, '');
}

/**
 * Maps real TourMomentEvent instances onto verified static MP3/WAV URLs in `public/sfx/edu/`
 * so OfflineAudioContext can render deterministic voice/SFX tracks without Web Speech TTS.
 */
export function resolveTourEventAudioUrl(ev: TourMomentEvent, lang: EpisodeLang): string | null {
  const prefix = lang === 'id' ? 'id' : 'en';

  if (ev.type === 'letter_checkpoint') {
    const ch = ev.checkpoint.letter.toUpperCase().replace(/[^A-Z]/g, '');
    if (!ch) return null;
    return `/sfx/edu/huruf_${prefix}/${ch}/huruf_${prefix}_${ch}.mp3`;
  }
  if (ev.type === 'bridge_plank_drop' || ev.type === 'toll_coin_count' || ev.type === 'animal_cross_count' || ev.type === 'rail_wagon_count' || ev.type === 'bump_hop' || ev.type === 'magnet_pull' || ev.type === 'pit_stop_step' || ev.type === 'drive_thru_item' || ev.type === 'domino_topple' || ev.type === 'fragile_plank_drop') {
    const n = Math.max(1, Math.min(20, Math.round(ev.count)));
    return `/sfx/edu/angka_${prefix}/${n}/angka_${prefix}_${n}.mp3`;
  }
  if (ev.type === 'shadow_tick' || ev.type === 'sound_tick' || ev.type === 'light_tick' || ev.type === 'crane_drop_tick' || ev.type === 'impostor_tick' || ev.type === 'peek_tick' || ev.type === 'rocket_tick' || ev.type === 'squeeze_tick') {
    const n = Math.max(1, Math.min(20, Math.round(ev.value)));
    return `/sfx/edu/angka_${prefix}/${n}/angka_${prefix}_${n}.mp3`;
  }
  if (ev.type === 'color_splash_enter' || ev.type === 'tunnel_reveal') {
    const colorId = normalizeAssetKey(ev.moment.colorNameEn ?? '');
    if (colorId) return `/sfx/edu/warna_${prefix}/${colorId}/warna_${prefix}_${colorId}.mp3`;
  }
  if (ev.type === 'animal_cross_start') {
    const animal = normalizeAssetKey(ev.moment.crossingAnimalId ?? '');
    if (['cow', 'dog', 'horse', 'sheep'].includes(animal)) {
      return `/sfx/edu/hewan/${animal}/hewan_${prefix}_${animal}.mp3`;
    }
  }
  if (ev.type === 'garage_match_done' || ev.type === 'mystery_box_smash' || ev.type === 'jump_ring_pass' || ev.type === 'rocket_launch' || ev.type === 'word_complete' || ev.type === 'ice_exit' || ev.type === 'ball_pit_exit' || ev.type === 'squeeze_pass' || ev.type === 'domino_finale' || ev.type === 'fragile_done') {
    return '/sfx/aksi/sorak/cheer_01.wav';
  }
  if (ev.type === 'shadow_start' || ev.type === 'sound_start' || ev.type === 'impostor_start' || ev.type === 'peek_start') {
    const key = ev.type === 'sound_start' ? 'quiz_animal' : 'quiz_shape';
    return `/sfx/edu/frasa_${prefix}/${key}/frasa_${prefix}_${key}.mp3`;
  }
  return null;
}

export function buildAudioCuesFromTourEvents(
  events: readonly TourMomentEvent[],
  timeSec: number,
  lang: EpisodeLang,
  seqStart = 0,
): AudioCueEvent[] {
  const cues: AudioCueEvent[] = [];
  for (let i = 0; i < events.length; i += 1) {
    const url = resolveTourEventAudioUrl(events[i], lang);
    if (!url) continue;
    const isSfx = url.includes('/aksi/');
    cues.push({
      id: `cue_${seqStart + i}_${Math.round(timeSec * 100)}`,
      startTimeSec: Math.max(0, timeSec),
      url,
      volume: isSfx ? 0.65 : 0.96,
      duckMusic: !isSfx,
      kind: isSfx ? 'sfx' : 'voice',
    });
  }
  return cues;
}

/**
 * Merges overlapping narration ducking intervals so background music lowers smoothly
 * without pumping/stuttering during rapid counting sequences.
 */
export function buildMusicDuckWindows(
  cues: readonly AudioCueEvent[],
  duckGain = 0.24,
  defaultVoiceSec = 1.15,
): DuckWindow[] {
  const raw: DuckWindow[] = cues
    .filter((c) => c.duckMusic)
    .map((c) => ({
      startSec: Math.max(0, c.startTimeSec - 0.08),
      endSec: c.startTimeSec + defaultVoiceSec,
      gain: duckGain,
    }))
    .sort((a, b) => a.startSec - b.startSec);

  const merged: DuckWindow[] = [];
  for (const w of raw) {
    const last = merged[merged.length - 1];
    if (last && w.startSec <= last.endSec + 0.15) {
      last.endSec = Math.max(last.endSec, w.endSec);
    } else {
      merged.push({ ...w });
    }
  }
  return merged;
}

export function sanitizeAudioCuesForDuration(
  cues: readonly AudioCueEvent[],
  durationSec: number,
): AudioCueEvent[] {
  return cues
    .filter((c) => c.startTimeSec >= 0 && c.startTimeSec < durationSec - 0.05)
    .sort((a, b) => a.startTimeSec - b.startTimeSec);
}

export function buildSimpleAudioCue(
  url: string,
  startTimeSec: number,
  seq: number,
  kind: 'voice' | 'sfx' = 'sfx',
): AudioCueEvent {
  return {
    id: `cue_${kind}_${seq}_${Math.round(startTimeSec * 100)}`,
    startTimeSec: Math.max(0, startTimeSec),
    url,
    volume: kind === 'sfx' ? 0.65 : 0.96,
    duckMusic: kind === 'voice',
    kind,
  };
}

export function resolveCountAudioUrl(num: number, lang: EpisodeLang): string {
  const n = Math.max(1, Math.min(20, Math.round(num)));
  const p = lang === 'id' ? 'id' : 'en';
  return `/sfx/edu/angka_${p}/${n}/angka_${p}_${n}.mp3`;
}

export function resolveLetterAudioUrl(letter: string, lang: EpisodeLang): string | null {
  const ch = letter.toUpperCase().replace(/[^A-Z]/g, '');
  if (!ch) return null;
  const p = lang === 'id' ? 'id' : 'en';
  return `/sfx/edu/huruf_${p}/${ch}/huruf_${p}_${ch}.mp3`;
}

export function resolveColorAudioUrl(colorNameEn: string, lang: EpisodeLang): string | null {
  const key = normalizeAssetKey(colorNameEn);
  if (!key) return null;
  const p = lang === 'id' ? 'id' : 'en';
  return `/sfx/edu/warna_${p}/${key}/warna_${p}_${key}.mp3`;
}
