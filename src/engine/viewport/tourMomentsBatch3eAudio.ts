import * as THREE from 'three';
import type { TourMomentEvent } from '../../sim/tourMoments/index.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface Batch3eAudioDeps {
  triggerPartyEffects: (pos: THREE.Vector3, rainbow?: boolean) => void;
  spawnBurst: (pos: THREE.Vector3, color: string, count: number) => void;
}

export function handleBatch3eTourEvent(
  ev: TourMomentEvent,
  cur: SimulatorViewportProps,
  pos: THREE.Vector3,
  lang: 'id' | 'en',
  deps: Batch3eAudioDeps,
): boolean {
  const isId = lang === 'id';

  if (ev.type === 'squeeze_start') {
    cur.audioEngine.playGateDing();
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.promptId : ev.moment.promptEn, lang, 'tts-only', {
      rate: 0.98, pitch: 1.08, minDuckMs: 1500, allowEvenIfNoTts: true,
    });
    return true;
  }
  if (ev.type === 'squeeze_tick') {
    cur.audioEngine.playCountPopChime(ev.value);
    cur.audioEngine.playNumberVoice(ev.value, lang, { skipChime: true });
    return true;
  }
  if (ev.type === 'squeeze_pass') {
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    deps.triggerPartyEffects(new THREE.Vector3(pos.x, pos.y + 2.4, pos.z), true);
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 2.0, pos.z), '#34d399', 22);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', {
      rate: 1.0, pitch: 1.12, minDuckMs: 1400, allowEvenIfNoTts: true,
    });
    return true;
  }
  if (ev.type === 'domino_start') {
    cur.audioEngine.playGateDing();
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.promptId : ev.moment.promptEn, lang, 'tts-only', {
      rate: 0.98, pitch: 1.06, minDuckMs: 1500, allowEvenIfNoTts: true,
    });
    return true;
  }
  if (ev.type === 'domino_topple') {
    cur.audioEngine.playCountPopChime(ev.count);
    cur.audioEngine.playNumberVoice(ev.count, lang, { skipChime: true });
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 1.8, pos.z), '#f59e0b', 10);
    return true;
  }
  if (ev.type === 'domino_finale') {
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    deps.triggerPartyEffects(new THREE.Vector3(pos.x, pos.y + 2.6, pos.z), true);
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 2.2, pos.z), '#facc15', 26);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', {
      rate: 1.0, pitch: 1.12, minDuckMs: 1500, allowEvenIfNoTts: true,
    });
    return true;
  }
  if (ev.type === 'fragile_start') {
    cur.audioEngine.playGateDing();
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.promptId : ev.moment.promptEn, lang, 'tts-only', {
      rate: 0.98, pitch: 1.06, minDuckMs: 1500, allowEvenIfNoTts: true,
    });
    return true;
  }
  if (ev.type === 'fragile_plank_drop') {
    cur.audioEngine.playCountPopChime(ev.count);
    cur.audioEngine.playNumberVoice(ev.count, lang, { skipChime: true });
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 1.0, pos.z), '#38bdf8', 12);
    return true;
  }
  if (ev.type === 'fragile_done') {
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    deps.triggerPartyEffects(new THREE.Vector3(pos.x, pos.y + 2.4, pos.z), true);
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 1.8, pos.z), '#14b8a6', 22);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', {
      rate: 1.0, pitch: 1.12, minDuckMs: 1500, allowEvenIfNoTts: true,
    });
    return true;
  }
  return false;
}
