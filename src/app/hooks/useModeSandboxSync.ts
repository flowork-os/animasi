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
  spellingActive: boolean;
  quizActive: boolean;
  colorTunnelActive: boolean;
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
  spellingActive,
  quizActive,
  colorTunnelActive,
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
      spellingActive,
      quizActive,
      colorTunnelActive,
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
          studioSubMode === 'colors' ||
          studioSubMode === 'quiz' ||
          studioSubMode === 'guess_sound'));
    audioEngine.setVocalReactionsSuppressed(isEduFocus || !profile.audio.vocalReaction);
    audioEngine.setEduCleanAudioMode(
      modeProfileToAudioScope(profile) === 'play_edu_clean' || profile.id === 'edu_guess_sound',
    );
  }, [
    audioEngine,
    mode,
    paused,
    runActive,
    guessSoundActive,
    spellingActive,
    quizActive,
    colorTunnelActive,
    countingDropActive,
    rescueActive,
    battleActive,
    studioMainMode,
    studioSubMode,
  ]);
}
