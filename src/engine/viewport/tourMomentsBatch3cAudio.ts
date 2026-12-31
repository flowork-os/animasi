import * as THREE from 'three';
import type { TourMomentEvent } from '../../sim/tourMoments/index.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface Batch3cAudioDeps {
  triggerPartyEffects: (pos: THREE.Vector3, rainbow?: boolean) => void;
  spawnBurst: (pos: THREE.Vector3, color: string, count: number) => void;
}

export function handleBatch3cTourEvent(
  ev: TourMomentEvent,
  cur: SimulatorViewportProps,
  pos: THREE.Vector3,
  lang: 'id' | 'en',
  deps: Batch3cAudioDeps,
): boolean {
  const isId = lang === 'id';

  if (ev.type === 'drawbridge_raise') {
    cur.audioEngine.playGateDing();
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.promptId : ev.moment.promptEn, lang, 'tts-only', { rate: 0.95, pitch: 1.05, minDuckMs: 1800, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'drawbridge_horn') {
    cur.audioEngine.playGateDing();
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 1.8, pos.z), '#38bdf8', 14);
    return true;
  }
  if (ev.type === 'drawbridge_lower') {
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    deps.triggerPartyEffects(new THREE.Vector3(pos.x, pos.y + 2.2, pos.z), false);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', { rate: 0.98, pitch: 1.08, minDuckMs: 1500, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'bump_enter') {
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.promptId : ev.moment.promptEn, lang, 'tts-only', { rate: 1.0, pitch: 1.1, minDuckMs: 1400, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'bump_hop') {
    cur.audioEngine.playCountPopChime(ev.count);
    cur.audioEngine.playNumberVoice(ev.count, lang, { skipChime: true });
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 0.8, pos.z), '#facc15', 10);
    return true;
  }
  if (ev.type === 'bump_exit') {
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    deps.triggerPartyEffects(new THREE.Vector3(pos.x, pos.y + 2.2, pos.z), true);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', { rate: 0.98, pitch: 1.1, minDuckMs: 1400, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'ice_enter') {
    cur.audioEngine.playTunnelWashChime();
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 1.0, pos.z), '#bae6fd', 16);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.promptId : ev.moment.promptEn, lang, 'tts-only', { rate: 0.98, pitch: 1.08, minDuckMs: 1500, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'ice_strike') {
    cur.audioEngine.playCountPopChime(5);
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 1.8, pos.z), '#38bdf8', 26);
    return true;
  }
  if (ev.type === 'ice_exit') {
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    deps.triggerPartyEffects(new THREE.Vector3(pos.x, pos.y + 2.4, pos.z), true);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', { rate: 1.0, pitch: 1.12, minDuckMs: 1500, allowEvenIfNoTts: true });
    return true;
  }
  return false;
}
