import * as THREE from 'three';
import type { TourMomentEvent } from '../../sim/tourMoments/index.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface Batch1AudioDeps {
  realisticVfx: RealisticVfxSystem;
  triggerPartyEffects: (pos: THREE.Vector3, rainbow?: boolean) => void;
  spawnBurst: (pos: THREE.Vector3, color: string, count: number) => void;
  onApplyRunnerColor?: (colorHex: string) => void;
}

export function handleBatch1TourEvent(
  ev: TourMomentEvent,
  cur: SimulatorViewportProps,
  pos: THREE.Vector3,
  lang: 'id' | 'en',
  runnerId: string,
  deps: Batch1AudioDeps,
): boolean {
  const isId = lang === 'id';

  if (ev.type === 'color_splash_enter') {
    deps.onApplyRunnerColor?.(ev.colorHex);
    cur.audioEngine.playPaintSpraySound(1.0);
    deps.realisticVfx.emitMist(new THREE.Vector3(pos.x, pos.y + 1.5, pos.z), ev.colorHex, 10, 1.4);
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 1.8, pos.z), ev.colorHex, 18);
    cur.onColorWash?.(runnerId, ev.colorHex, isId ? ev.moment.promptId : ev.moment.promptEn);
    cur.audioEngine.playPaintColorVoice(
      { id: ev.moment.colorNameEn?.toLowerCase() ?? 'red', hex: ev.colorHex, nameEn: ev.moment.colorNameEn ?? 'Red', nameId: ev.moment.colorNameId ?? 'Merah' },
      { lang, phraseStyle: 'color', fallbackPhrase: isId ? ev.moment.promptId : ev.moment.promptEn, preferTts: true },
    );
    return true;
  }
  if (ev.type === 'color_splash_exit') {
    cur.audioEngine.playTunnelWashChime();
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', { rate: 0.96, pitch: 1.08, minDuckMs: 1400, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'garage_prompt') {
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.promptId : ev.moment.promptEn, lang, 'tts-only', { rate: 0.94, pitch: 1.05, minDuckMs: 1800, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'garage_match_done') {
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    deps.triggerPartyEffects(new THREE.Vector3(pos.x, pos.y + 2.2, pos.z), true);
    cur.audioEngine.playGarageSortVoice(ev.moment.colorHex ?? 'red', true, isId ? ev.moment.doneId : ev.moment.doneEn, lang);
    return true;
  }
  if (ev.type === 'light_red') {
    cur.audioEngine.playGateDing();
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.promptId : ev.moment.promptEn, lang, 'tts-only', { rate: 0.95, pitch: 1.0, minDuckMs: 1400, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'light_tick' || ev.type === 'shadow_tick') {
    cur.audioEngine.playCountdownTick(ev.value);
    return true;
  }
  if (ev.type === 'sound_tick') {
    cur.audioEngine.playCountdownTick(ev.value);
    if (ev.value === 2) {
      if (ev.moment.customItemId) {
        void cur.audioEngine.playCustomQuizAudio(ev.moment.customItemId, { gain: 1.0, skipStop: true });
      } else if (ev.moment.targetAssetId) {
        cur.audioEngine.playGuessSoundClue(ev.moment.targetAssetId, lang);
      }
    } else if (ev.value === 1) {
      cur.audioEngine.playBlackboxMysterySound(0.85);
    }
    return true;
  }
  if (ev.type === 'light_green') {
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 1.4, pos.z), '#34d399', 16);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', { rate: 1.0, pitch: 1.1, minDuckMs: 1400, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'shadow_start') {
    cur.audioEngine.playBlackboxMysterySound(0.95);
    cur.audioEngine.playPhraseVoice(isId ? ev.moment.promptId : ev.moment.promptEn, lang, 'tts-only', { rate: 0.94, pitch: 1.05, minDuckMs: 1600, allowEvenIfNoTts: true });
    return true;
  }
  if (ev.type === 'sound_start') {
    if (ev.moment.customItemId) {
      cur.audioEngine.playBlackboxMysterySound(0.8);
      void cur.audioEngine.playCustomQuizAudio(ev.moment.customItemId, { gain: 1.05, skipStop: true });
    } else if (ev.moment.targetAssetId) {
      cur.audioEngine.playGuessSoundPromptThenClue(ev.moment.targetAssetId, lang);
    } else {
      cur.audioEngine.playBlackboxMysterySound(1.0);
    }
    return true;
  }
  if (ev.type === 'shadow_reveal' || ev.type === 'sound_reveal') {
    deps.triggerPartyEffects(new THREE.Vector3(pos.x, pos.y + 2.4, pos.z), true);
    const label = isId ? ev.moment.targetLabelId : ev.moment.targetLabelEn;
    const praise = isId ? `Hebat! Ini ${label ?? ''}!` : `Awesome! It's ${label ?? ''}!`;
    if (ev.moment.customItemId) {
      cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
      void cur.audioEngine.playCustomQuizAudio(ev.moment.customItemId, { gain: 1.05, skipStop: true });
      cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', { rate: 0.96, pitch: 1.08, minDuckMs: 1800, allowEvenIfNoTts: true });
    } else if (ev.moment.soundKind === 'siren' && ev.moment.sirenKind) {
      cur.audioEngine.playSirenPulse(ev.moment.sirenKind, 1.0, 'siren');
      cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
      cur.audioEngine.playPhraseVoice(praise, lang, 'tts-only', { rate: 0.96, pitch: 1.08, minDuckMs: 1800, allowEvenIfNoTts: true });
    } else if (ev.moment.targetAssetId) {
      cur.audioEngine.playGuessSoundReveal(ev.moment.targetAssetId, lang, {
        label,
        kind: ev.moment.soundKind === 'creature' ? 'animal' : 'vehicle',
      });
    } else {
      cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
      cur.audioEngine.playPhraseVoice(isId ? ev.moment.doneId : ev.moment.doneEn, lang, 'tts-only', { rate: 0.96, pitch: 1.08, minDuckMs: 1800, allowEvenIfNoTts: true });
    }
    return true;
  }
  return false;
}
