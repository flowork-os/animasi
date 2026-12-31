import { useEffect } from 'react';
import { modeProfileToAudioScope, resolveActiveModeProfile } from '../../sim/modeSandbox.ts';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import type { StudioMainMode, StudioSubMode } from '../../components/RunPanel.tsx';
import type { AppMode } from '../../sim/types.ts';

interface UseModeSandboxSyncParams {
  audioEngine: StudioAudioEngine;
  mode: AppMode;
  paused: boolean;
  runActive: boolean;
  guessSoundActive: boolean;
  shadowQuizActive: boolean;
  colorTunnelActive: boolean;
  garageMatchActive: boolean;
  convoyOrderActive: boolean;
  crashRaceActive: boolean;
  escapeRunActive: boolean;
  tugOfWarActive: boolean;
  dominoChainActive: boolean;
  squeezeGateActive: boolean;
  fragileBridgeActive: boolean;
  rescueTeamActive: boolean;
  spellingActive: boolean;
  quizActive: boolean;
  countingDropActive: boolean;
  rescueActive: boolean;
  battleActive: boolean;
  studioMainMode: StudioMainMode;
  studioSubMode: StudioSubMode;
}

export function useModeSandboxSync({
  audioEngine,
  mode,
  paused,
  runActive,
  guessSoundActive,
  shadowQuizActive,
  colorTunnelActive,
  garageMatchActive,
  convoyOrderActive,
  crashRaceActive,
  escapeRunActive,
  tugOfWarActive,
  dominoChainActive,
  squeezeGateActive,
  fragileBridgeActive,
  rescueTeamActive,
  spellingActive,
  quizActive,
  countingDropActive,
  rescueActive,
  battleActive,
  studioMainMode,
  studioSubMode,
}: UseModeSandboxSyncParams) {
  useEffect(() => {
    const profile = resolveActiveModeProfile({
      mode,
      paused,
      guessSoundActive,
      shadowQuizActive,
      spellingActive,
      quizActive,
      colorTunnelActive,
      garageMatchActive,
      convoyOrderActive,
      crashRaceActive,
      escapeRunActive,
      tugOfWarActive,
      dominoChainActive,
      squeezeGateActive,
      fragileBridgeActive,
      rescueTeamActive,
      countingDropActive,
      rescueActive,
      battleActive,
      runActive,
    });
    audioEngine.applyModeAudioPolicy(profile.audio);
    const isEduFocus =
      profile.category === 'edu' ||
      (studioMainMode === 'auto' &&
        (studioSubMode === 'spell' ||
          studioSubMode === 'az' ||
          studioSubMode === 'shapes' ||
          studioSubMode === 'quiz' ||
          studioSubMode === 'guess_sound' ||
          studioSubMode === 'shadow_quiz' ||
          studioSubMode === 'colors' ||
          studioSubMode === 'garage_match' ||
          studioSubMode === 'convoy_order'));
    audioEngine.setVocalReactionsSuppressed(isEduFocus || !profile.audio.vocalReaction);
    audioEngine.setEduCleanAudioMode(false);
  }, [
    audioEngine,
    mode,
    paused,
    runActive,
    guessSoundActive,
    shadowQuizActive,
    colorTunnelActive,
    garageMatchActive,
    convoyOrderActive,
    crashRaceActive,
    escapeRunActive,
    tugOfWarActive,
    dominoChainActive,
    squeezeGateActive,
    fragileBridgeActive,
    rescueTeamActive,
    spellingActive,
    quizActive,
    countingDropActive,
    rescueActive,
    battleActive,
    studioMainMode,
    studioSubMode,
  ]);
}
