import * as THREE from 'three';
import type { TourMomentEvent } from '../../sim/tourMoments/index.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface Batch2bAudioDeps {
  triggerPartyEffects: (pos: THREE.Vector3, rainbow?: boolean) => void;
  spawnBurst: (pos: THREE.Vector3, color: string, count: number) => void;
  onApplyRunnerColor?: (colorHex: string) => void;
}

export function handleBatch2bTourEvent(
  ev: TourMomentEvent,
  cur: SimulatorViewportProps,
  pos: THREE.Vector3,
  lang: 'id' | 'en',
  deps: Batch2bAudioDeps,
): boolean {
  const isId = lang === 'id';

  if (ev.type === 'crane_drop_start') {
    cur.audioEngine.playGateDing();
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.promptId : ev.moment.promptEn, lang, 'tts-only', { rate: 0.95, pitch: 1.05, minDuckMs: 1600, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'crane_drop_tick') {
    cur.audioEngine.playCountPopChime(ev.value);
    cur.audioEngine.playNumberVoice(ev.value, lang, { skipChime: true });
    return true;
  }
  if (ev.type === 'crane_drop_land') {
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 1.5, pos.z), ev.moment.colorHex ?? '#facc15', 22);
    deps.triggerPartyEffects(new THREE.Vector3(pos.x, pos.y + 2.4, pos.z), false);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', { rate: 0.96, pitch: 1.08, minDuckMs: 1500, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'pit_stop_enter') {
    cur.audioEngine.playGateDing();
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.promptId : ev.moment.promptEn, lang, 'tts-only', { rate: 0.96, pitch: 1.04, minDuckMs: 1600, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'pit_stop_step') {
    cur.audioEngine.playCountPopChime(ev.count + 1);
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 1.5, pos.z), '#22c55e', 12);
    return true;
  }
  if (ev.type === 'pit_stop_ready') {
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    deps.triggerPartyEffects(new THREE.Vector3(pos.x, pos.y + 2.2, pos.z), true);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', { rate: 1.02, pitch: 1.12, minDuckMs: 1400, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'tunnel_enter') {
    cur.audioEngine.playPaintSpraySound(0.7);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.promptId : ev.moment.promptEn, lang, 'tts-only', { rate: 0.94, pitch: 1.05, minDuckMs: 1500, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'tunnel_reveal') {
    deps.onApplyRunnerColor?.(ev.colorHex);
    cur.audioEngine.playTunnelWashChime();
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    deps.triggerPartyEffects(new THREE.Vector3(pos.x, pos.y + 2.2, pos.z), true);
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 1.8, pos.z), ev.colorHex, 24);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', { rate: 0.98, pitch: 1.12, minDuckMs: 1600, allowEvenIfNoTts: true });
    return true;
  }
  return false;
}
