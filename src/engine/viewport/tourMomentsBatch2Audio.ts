import * as THREE from 'three';
import type { TourMomentEvent } from '../../sim/tourMoments/index.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface Batch2AudioDeps {
  realisticVfx: RealisticVfxSystem;
  triggerPartyEffects: (pos: THREE.Vector3, rainbow?: boolean) => void;
  spawnBurst: (pos: THREE.Vector3, color: string, count: number) => void;
}

export function handleBatch2TourEvent(
  ev: TourMomentEvent,
  cur: SimulatorViewportProps,
  pos: THREE.Vector3,
  lang: 'id' | 'en',
  deps: Batch2AudioDeps,
): boolean {
  const isId = lang === 'id';

  if (ev.type === 'mud_enter') {
    cur.audioEngine.playWaterSpray();
    deps.realisticVfx.emitSmoke(new THREE.Vector3(pos.x, pos.y + 0.8, pos.z), '#78350f', 4, 1.25, 0.8);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.promptId : ev.moment.promptEn, lang, 'tts-only', { rate: 0.96, pitch: 1.02, minDuckMs: 1600, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'mud_exit') {
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 1.2, pos.z), '#92400e', 14);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', { rate: 0.98, pitch: 1.08, minDuckMs: 1600, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'animal_cross_start') {
    cur.audioEngine.playGateDing();
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.promptId : ev.moment.promptEn, lang, 'tts-only', { rate: 0.94, pitch: 1.05, minDuckMs: 1600, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'animal_cross_count') {
    cur.audioEngine.playCountPopChime(ev.count);
    cur.audioEngine.playNumberVoice(ev.count, lang, { skipChime: true });
    if (ev.moment.crossingAnimalId && ev.count === 1) {
      cur.audioEngine.playCreatureVoice(ev.moment.crossingAnimalId);
    }
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 1.8, pos.z), ev.moment.accentColor ?? '#facc15', 10);
    return true;
  }
  if (ev.type === 'animal_cross_done') {
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    deps.triggerPartyEffects(new THREE.Vector3(pos.x, pos.y + 2.2, pos.z), false);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', { rate: 0.96, pitch: 1.08, minDuckMs: 1500, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'rail_gate_down') {
    cur.audioEngine.playGateDing();
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.promptId : ev.moment.promptEn, lang, 'tts-only', { rate: 0.95, pitch: 1.04, minDuckMs: 1500, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'rail_wagon_count') {
    cur.audioEngine.playCountPopChime(ev.count);
    cur.audioEngine.playNumberVoice(ev.count, lang, { skipChime: true });
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 1.8, pos.z), '#f87171', 8);
    return true;
  }
  if (ev.type === 'rail_gate_up') {
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', { rate: 0.98, pitch: 1.1, minDuckMs: 1400, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'jump_launch') {
    cur.audioEngine.playPaintSpraySound(0.75);
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 1.2, pos.z), '#f59e0b', 16);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.promptId : ev.moment.promptEn, lang, 'tts-only', { rate: 1.02, pitch: 1.12, minDuckMs: 1400, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'jump_ring_pass') {
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    deps.triggerPartyEffects(new THREE.Vector3(pos.x, pos.y + 3.8, pos.z), true);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', { rate: 1.0, pitch: 1.12, minDuckMs: 1400, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'toll_arrive') {
    cur.audioEngine.playGateDing();
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.promptId : ev.moment.promptEn, lang, 'tts-only', { rate: 0.94, pitch: 1.05, minDuckMs: 1500, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'toll_coin_count') {
    cur.audioEngine.playCountPopChime(ev.count + 2);
    cur.audioEngine.playNumberVoice(ev.count, lang, { skipChime: true });
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 2.4, pos.z), '#facc15', 14);
    return true;
  }
  if (ev.type === 'toll_gate_open') {
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    deps.triggerPartyEffects(new THREE.Vector3(pos.x, pos.y + 2.4, pos.z), false);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', { rate: 0.98, pitch: 1.08, minDuckMs: 1400, allowEvenIfNoTts: true });
    return true;
  }
  return false;
}
