import * as THREE from 'three';
import type { TourMomentEvent } from '../../sim/tourMoments/index.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface Batch3bAudioDeps {
  triggerPartyEffects: (pos: THREE.Vector3, rainbow?: boolean) => void;
  spawnBurst: (pos: THREE.Vector3, color: string, count: number) => void;
}

export function handleBatch3bTourEvent(
  ev: TourMomentEvent,
  cur: SimulatorViewportProps,
  pos: THREE.Vector3,
  lang: 'id' | 'en',
  deps: Batch3bAudioDeps,
): boolean {
  const isId = lang === 'id';

  if (ev.type === 'peek_start') {
    cur.audioEngine.playGateDing();
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.promptId : ev.moment.promptEn, lang, 'tts-only', { rate: 0.95, pitch: 1.06, minDuckMs: 1800, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'peek_tick') {
    cur.audioEngine.playCountPopChime(ev.value);
    cur.audioEngine.playNumberVoice(ev.value, lang, { skipChime: true });
    return true;
  }
  if (ev.type === 'peek_reveal') {
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    deps.triggerPartyEffects(new THREE.Vector3(pos.x, pos.y + 2.4, pos.z), true);
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 1.8, pos.z), '#34d399', 22);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', { rate: 0.98, pitch: 1.12, minDuckMs: 1600, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'size_gate_prompt') {
    cur.audioEngine.playGateDing();
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.promptId : ev.moment.promptEn, lang, 'tts-only', { rate: 0.95, pitch: 1.05, minDuckMs: 1700, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'size_gate_pass') {
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    deps.triggerPartyEffects(new THREE.Vector3(pos.x, pos.y + 2.3, pos.z), false);
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 1.8, pos.z), '#a78bfa', 18);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', { rate: 0.98, pitch: 1.1, minDuckMs: 1500, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'ball_pit_enter') {
    cur.audioEngine.playFoamWashBubbles();
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 1.6, pos.z), ev.moment.colorHex ?? '#ec4899', 24);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.promptId : ev.moment.promptEn, lang, 'tts-only', { rate: 1.0, pitch: 1.1, minDuckMs: 1500, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'ball_pit_exit') {
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    deps.triggerPartyEffects(new THREE.Vector3(pos.x, pos.y + 2.2, pos.z), true);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', { rate: 0.98, pitch: 1.1, minDuckMs: 1400, allowEvenIfNoTts: true });
    return true;
  }
  return false;
}
