import * as THREE from 'three';
import type { TourMomentEvent } from '../../sim/tourMoments/index.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface Batch3aAudioDeps {
  triggerPartyEffects: (pos: THREE.Vector3, rainbow?: boolean) => void;
  spawnBurst: (pos: THREE.Vector3, color: string, count: number) => void;
}

export function handleBatch3aTourEvent(
  ev: TourMomentEvent,
  cur: SimulatorViewportProps,
  pos: THREE.Vector3,
  lang: 'id' | 'en',
  deps: Batch3aAudioDeps,
): boolean {
  const isId = lang === 'id';

  if (ev.type === 'mystery_box_prompt') {
    cur.audioEngine.playGateDing();
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.promptId : ev.moment.promptEn, lang, 'tts-only', { rate: 0.98, pitch: 1.08, minDuckMs: 1400, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'mystery_box_smash') {
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    deps.triggerPartyEffects(new THREE.Vector3(pos.x, pos.y + 2.4, pos.z), true);
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 1.8, pos.z), ev.moment.colorHex ?? '#facc15', 26);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', { rate: 1.0, pitch: 1.12, minDuckMs: 1600, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'impostor_start') {
    cur.audioEngine.playGateDing();
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.promptId : ev.moment.promptEn, lang, 'tts-only', { rate: 0.95, pitch: 1.06, minDuckMs: 1800, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'impostor_tick') {
    cur.audioEngine.playCountPopChime(ev.value);
    cur.audioEngine.playNumberVoice(ev.value, lang, { skipChime: true });
    return true;
  }
  if (ev.type === 'impostor_reveal') {
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    deps.triggerPartyEffects(new THREE.Vector3(pos.x, pos.y + 2.6, pos.z), true);
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 2.0, pos.z), '#34d399', 22);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', { rate: 0.98, pitch: 1.12, minDuckMs: 1500, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'drive_thru_arrive') {
    cur.audioEngine.playGateDing();
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.promptId : ev.moment.promptEn, lang, 'tts-only', { rate: 0.95, pitch: 1.04, minDuckMs: 1600, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'drive_thru_item') {
    cur.audioEngine.playCountPopChime(ev.count + 2);
    cur.audioEngine.playNumberVoice(ev.count, lang, { skipChime: true });
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 1.8, pos.z), '#fb923c', 10);
    return true;
  }
  if (ev.type === 'drive_thru_ready') {
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    deps.triggerPartyEffects(new THREE.Vector3(pos.x, pos.y + 2.2, pos.z), false);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', { rate: 0.98, pitch: 1.1, minDuckMs: 1500, allowEvenIfNoTts: true });
    return true;
  }
  return false;
}
