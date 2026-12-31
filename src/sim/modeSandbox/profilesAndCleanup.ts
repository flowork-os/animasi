import defaultsJson from '../../modes/defaults.json';
import { MODE_FOLDER_MANIFESTS } from '../../modes/registry.generated.ts';
import type {
  ModeAdsPolicy,
  ModeAntiDuplicatePolicy,
  ModeAudioPolicy,
  ModeCameraPolicy,
  ModeCategory,
  ModeHudPolicy,
  ModeId,
  ModeManifestDefaults,
  ModePlayerPolicy,
  ModeProfile,
  ModeRecordingPolicy,
  ModeWorldPolicy,
} from './types.ts';

const BASE = defaultsJson as unknown as ModeManifestDefaults;

function makeProfile(id: ModeId, category: ModeCategory, patch: {
  world?: Partial<ModeWorldPolicy>;
  player?: Partial<ModePlayerPolicy>;
  audio?: Partial<ModeAudioPolicy>;
  camera?: Partial<ModeCameraPolicy>;
  hud?: Partial<ModeHudPolicy>;
  ads?: Partial<ModeAdsPolicy>;
  recording?: Partial<ModeRecordingPolicy>;
  antiDuplicate?: Partial<ModeAntiDuplicatePolicy>;
} = {}): ModeProfile {
  return {
    id,
    category,
    world: { ...BASE.world, ...patch.world },
    player: { ...BASE.player, ...patch.player },
    audio: { ...BASE.audio, ...patch.audio },
    camera: { ...BASE.camera, ...patch.camera },
    hud: { ...BASE.hud, ...patch.hud },
    ads: { ...BASE.ads, ...patch.ads },
    recording: { ...BASE.recording, ...patch.recording },
    antiDuplicate: { ...BASE.antiDuplicate, ...patch.antiDuplicate },
  };
}

export function getModeProfile(modeId: ModeId): ModeProfile {
  const manifest = MODE_FOLDER_MANIFESTS[modeId];
  if (manifest) {
    const category: ModeCategory = manifest.category === 'challenge' ? 'action' : manifest.category;
    return makeProfile(manifest.id, category, {
      world: manifest.world,
      player: manifest.player,
      audio: manifest.audio,
      camera: manifest.camera,
      hud: manifest.hud,
      ads: manifest.ads,
      recording: manifest.recording,
      antiDuplicate: manifest.antiDuplicate,
    });
  }
  if (modeId === 'editor' || modeId === 'paused') {
    return makeProfile(modeId, 'core', {
      world: { backgroundMovers: 'keep', staticDecor: 'keep' },
      audio: { engine: false, siren: false, vocalReaction: false, worldSfx: false, movementStep: false, eduQuiz: false, ambientWind: false, music: true, ui: true, allowTtsFallback: false },
    });
  }
  if (modeId.startsWith('battle') || modeId.startsWith('challenge_')) {
    return makeProfile(modeId, 'action', {
      world: { autoTraffic: modeId === 'challenge_police_chase', backgroundMovers: 'active', destructibles: true, weatherParticles: true, treeTopple: true, carDent: true, fireAndDamage: true, playgroundTriggers: true },
      player: { manualControl: modeId === 'battle_manual' || modeId.startsWith('challenge_'), weaponsEnabled: true, allowVehicleSwitch: true },
      audio: { engine: true, siren: true, vocalReaction: true, worldSfx: true, movementStep: true, eduQuiz: false, ambientWind: true, music: true, ui: true, allowTtsFallback: false },
      camera: { director: 'battle', allowUserOrbit: true },
      hud: { showBattleHud: true, showDriveHud: modeId === 'battle_manual' },
    });
  }
  if (modeId.startsWith('edu_')) {
    return makeProfile(modeId, 'edu', {
      world: { autoTraffic: false, backgroundMovers: modeId === 'edu_guess_sound' ? 'freeze_hide' : 'keep', carWashTriggers: modeId === 'edu_colors', rescueDispatch: modeId === 'edu_rescue', playgroundTriggers: true },
      player: { manualControl: false, weaponsEnabled: false },
      audio: { engine: modeId !== 'edu_guess_sound', siren: modeId !== 'edu_guess_sound', vocalReaction: false, worldSfx: false, movementStep: modeId !== 'edu_guess_sound', eduQuiz: true, ambientWind: false, music: true, ui: true, allowTtsFallback: true },
      camera: { director: 'edu', allowUserOrbit: false },
      hud: { showEduBanner: true },
    });
  }
  return makeProfile(modeId, 'play', {
    world: { autoTraffic: true, backgroundMovers: 'active', destructibles: true, weatherParticles: true, treeTopple: true, carDent: true, fireAndDamage: true, playgroundTriggers: true, carWashTriggers: true, rescueDispatch: true },
    player: { manualControl: modeId === 'play_free', allowVehicleSwitch: true, allowTrailerHitch: true, weaponsEnabled: true },
    audio: { engine: true, siren: true, vocalReaction: true, worldSfx: true, movementStep: true, eduQuiz: true, ambientWind: true, music: true, ui: true, allowTtsFallback: true },
    camera: { director: modeId === 'play_auto_run' ? 'auto' : 'follow', allowUserOrbit: true },
    hud: { showDriveHud: true },
  });
}

export function resolveActiveModeProfile(flags: {
  mode?: string;
  paused?: boolean;
  battleActive?: boolean;
  battleManual?: boolean;
  guessSoundActive?: boolean;
  shadowQuizActive?: boolean;
  spellingActive?: boolean;
  quizActive?: boolean;
  colorTunnelActive?: boolean;
  garageMatchActive?: boolean;
  convoyOrderActive?: boolean;
  crashRaceActive?: boolean;
  escapeRunActive?: boolean;
  tugOfWarActive?: boolean;
  dominoChainActive?: boolean;
  squeezeGateActive?: boolean;
  fragileBridgeActive?: boolean;
  rescueTeamActive?: boolean;
  countingDropActive?: boolean;
  rescueActive?: boolean;
  runActive?: boolean;
  studioMainMode?: string;
  studioSubMode?: string;
}): ModeProfile {
  if (flags.paused) return getModeProfile('paused');
  if (flags.guessSoundActive) return getModeProfile('edu_guess_sound');
  if (flags.shadowQuizActive) return getModeProfile('edu_shadow_quiz');
  if (flags.crashRaceActive) return getModeProfile('challenge_crash_race');
  if (flags.escapeRunActive) return getModeProfile('challenge_escape_run');
  if (flags.tugOfWarActive) return getModeProfile('challenge_tug_of_war');
  if (flags.dominoChainActive) return getModeProfile('challenge_domino_chain');
  if (flags.squeezeGateActive) return getModeProfile('challenge_squeeze_gate');
  if (flags.fragileBridgeActive) return getModeProfile('challenge_fragile_bridge');
  if (flags.rescueTeamActive) return getModeProfile('challenge_rescue_team');
  if (flags.battleActive) return getModeProfile(flags.battleManual ? 'battle_manual' : 'battle_auto');
  if (flags.quizActive) return getModeProfile('edu_quiz');
  if (flags.colorTunnelActive) return getModeProfile('edu_colors');
  if (flags.garageMatchActive) return getModeProfile('edu_garage_match');
  if (flags.convoyOrderActive) return getModeProfile('edu_convoy_order');
  if (flags.countingDropActive) return getModeProfile('edu_counting_drop');
  if (flags.rescueActive) return getModeProfile('edu_rescue');
  if (flags.spellingActive) return getModeProfile('edu_spell');
  if (flags.runActive) return getModeProfile('play_auto_run');
  if (flags.mode === 'play') return getModeProfile('play_free');
  return getModeProfile('editor');
}

export function modeProfileToAudioScope(profile: ModeProfile): ModeAudioPolicy {
  return { ...profile.audio };
}

export function isModeAudioChannelAllowed(
  policy: ModeAudioPolicy | null | undefined,
  channel: keyof ModeAudioPolicy | 'edu_quiz' | 'vocal_reaction' | 'world_sfx' | 'movement_step' | string,
): boolean {
  if (!policy) return true;
  const map: Record<string, keyof ModeAudioPolicy> = {
    edu_quiz: 'eduQuiz',
    vocal_reaction: 'vocalReaction',
    world_sfx: 'worldSfx',
    movement_step: 'movementStep',
  };
  const key = (map[channel] ?? channel) as keyof ModeAudioPolicy;
  return Boolean(policy[key]);
}

export function shouldHideBackgroundMovers(profile: ModeProfile | null | undefined): boolean {
  const mode = profile?.world.backgroundMovers;
  return mode === 'freeze_hide' || mode === 'hide';
}

export function isBackgroundMoverInteraction(interaction: string): boolean {
  return interaction === 'vehicle' || interaction === 'aircraft' || interaction === 'animal' || interaction === 'character' || interaction === 'trailer';
}

export function computeModeTransitionCleanup(fromMode: ModeId, toMode: ModeId): {
  flushAudio: boolean;
  clearProjectiles: boolean;
  resetOverlays: boolean;
  changed: boolean;
  flushTransientAudio: boolean;
  clearTrafficAgents: boolean;
  clearRunDistances: boolean;
  clearQuizLatch: boolean;
  clearCrashMemory: boolean;
  restoreSandboxHidden: boolean;
  teardownSpellingScene: boolean;
  teardownGuessSoundStage: boolean;
  teardownShadowQuizStage: boolean;
  teardownRescueState: boolean;
} {
  const changed = fromMode !== toMode;
  return {
    changed,
    flushAudio: changed,
    clearProjectiles: changed,
    resetOverlays: changed,
    flushTransientAudio: changed,
    clearTrafficAgents: changed,
    clearRunDistances: changed,
    clearQuizLatch: changed,
    clearCrashMemory: changed,
    restoreSandboxHidden: changed,
    teardownSpellingScene: changed && fromMode === 'edu_spell',
    teardownGuessSoundStage: changed && fromMode === 'edu_guess_sound',
    teardownShadowQuizStage: changed && fromMode === 'edu_shadow_quiz',
    teardownRescueState: changed && fromMode === 'edu_rescue',
  };
}
