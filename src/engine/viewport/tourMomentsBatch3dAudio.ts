import * as THREE from 'three';
import type { TourMomentEvent } from '../../sim/tourMoments/index.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface Batch3dAudioDeps {
  triggerPartyEffects: (pos: THREE.Vector3, rainbow?: boolean) => void;
  spawnBurst: (pos: THREE.Vector3, color: string, count: number) => void;
}

export function handleBatch3dTourEvent(
  ev: TourMomentEvent,
  cur: SimulatorViewportProps,
  pos: THREE.Vector3,
  lang: 'id' | 'en',
  deps: Batch3dAudioDeps,
): boolean {
  const isId = lang === 'id';

  if (ev.type === 'magnet_start') {
    cur.audioEngine.playGateDing();
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.promptId : ev.moment.promptEn, lang, 'tts-only', { rate: 0.98, pitch: 1.08, minDuckMs: 1500, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'magnet_pull') {
    cur.audioEngine.playCountPopChime(ev.count);
    cur.audioEngine.playNumberVoice(ev.count, lang, { skipChime: true });
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 2.0, pos.z), '#facc15', 10);
    return true;
  }
  if (ev.type === 'magnet_done') {
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    deps.triggerPartyEffects(new THREE.Vector3(pos.x, pos.y + 2.4, pos.z), true);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', { rate: 1.0, pitch: 1.1, minDuckMs: 1400, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'boulder_start') {
    cur.audioEngine.playGateDing();
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.promptId : ev.moment.promptEn, lang, 'tts-only', { rate: 1.02, pitch: 1.1, minDuckMs: 1500, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'boulder_dodged') {
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 1.8, pos.z), '#a8a29e', 18);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', { rate: 0.98, pitch: 1.08, minDuckMs: 1400, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'rocket_start') {
    cur.audioEngine.playGateDing();
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.promptId : ev.moment.promptEn, lang, 'tts-only', { rate: 0.96, pitch: 1.06, minDuckMs: 1700, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'rocket_tick') {
    cur.audioEngine.playCountPopChime(ev.value);
    cur.audioEngine.playNumberVoice(ev.value, lang, { skipChime: true });
    return true;
  }
  if (ev.type === 'rocket_launch') {
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    deps.triggerPartyEffects(new THREE.Vector3(pos.x, pos.y + 3.0, pos.z), true);
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 2.2, pos.z), '#f97316', 28);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', { rate: 1.0, pitch: 1.15, minDuckMs: 1600, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'delivery_arrive') {
    cur.audioEngine.playGateDing();
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.promptId : ev.moment.promptEn, lang, 'tts-only', { rate: 0.96, pitch: 1.05, minDuckMs: 1500, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'delivery_done') {
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    deps.triggerPartyEffects(new THREE.Vector3(pos.x, pos.y + 2.2, pos.z), false);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', { rate: 0.98, pitch: 1.1, minDuckMs: 1500, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'billboard_enter') {
    cur.audioEngine.playTunnelWashChime();
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 2.2, pos.z), '#fde047', 20);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.promptId : ev.moment.promptEn, lang, 'tts-only', { rate: 1.0, pitch: 1.1, minDuckMs: 1400, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'billboard_exit') {
    deps.triggerPartyEffects(new THREE.Vector3(pos.x, pos.y + 2.5, pos.z), true);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', { rate: 1.0, pitch: 1.1, minDuckMs: 1400, allowEvenIfNoTts: true });
    return true;
  }
  return false;
}
