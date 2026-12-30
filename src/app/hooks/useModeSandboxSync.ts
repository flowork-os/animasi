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
      guessSoundActive: false,
      spellingActive,
      quizActive,
      colorTunnelActive: false,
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
          studioSubMode === 'quiz'));
    audioEngine.setVocalReactionsSuppressed(isEduFocus || !profile.audio.vocalReaction);
    audioEngine.setEduCleanAudioMode(profile.category === 'edu');
  }, [
    audioEngine,
    mode,
    paused,
    runActive,
    spellingActive,
    quizActive,
    countingDropActive,
    rescueActive,
    battleActive,
    studioMainMode,
    studioSubMode,
  ]);
}
