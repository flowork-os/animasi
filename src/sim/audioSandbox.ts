/**
 * Centralized Audio Sandbox / Channel Isolation Policy.
 *
 * Every sound in the studio belongs to exactly one `AudioChannel`.
 * At any moment, the runtime runs in exactly one `AudioSandboxScope`.
 * `StudioAudioEngine` enforces this BOTH logically (blocking triggers & clearing delayed timers)
 * AND at the Web Audio graph level (dedicated GainNode sub-buses snapped to 0 for blocked channels),
 * guaranteeing zero cross-mode audio leaks (no stray motors, sirens, screams, crashes, or stale timers).
 */

export type AudioChannel =
  | 'engine'
  | 'siren'
  | 'vocal_reaction'
  | 'world_sfx'
  | 'movement_step'
  | 'edu_quiz'
  | 'music'
  | 'ui';

export const ALL_AUDIO_CHANNELS: readonly AudioChannel[] = [
  'engine',
  'siren',
  'vocal_reaction',
  'world_sfx',
  'movement_step',
  'edu_quiz',
  'music',
  'ui',
] as const;

export type AudioSandboxScope =
  | 'editor'
  | 'paused'
  | 'play_free'
  | 'play_auto_run'
  | 'play_edu_clean'
  | 'play_guess_sound';

const SCOPE_ALLOWED_CHANNELS: Record<AudioSandboxScope, ReadonlySet<AudioChannel>> = {
  // Editor: zero world simulation noise, only music & UI feedback.
  editor: new Set<AudioChannel>(['music', 'ui']),

  // Global pause: silence all active simulation/quiz audio immediately.
  paused: new Set<AudioChannel>(['music', 'ui']),

  // Normal manual play mode.
  play_free: new Set<AudioChannel>([
    'engine',
    'siren',
    'vocal_reaction',
    'world_sfx',
    'movement_step',
    'edu_quiz',
    'music',
    'ui',
  ]),

  // Auto-track / waypoint run mode.
  play_auto_run: new Set<AudioChannel>([
    'engine',
    'siren',
    'vocal_reaction',
    'world_sfx',
    'movement_step',
    'edu_quiz',
    'music',
    'ui',
  ]),

  // Clean educational modes (Spelling, Color Tunnel, Birthday, Garage Sort, Quiz):
  // strictly no sirens, screams, weapons, crashes, or explosions.
  play_edu_clean: new Set<AudioChannel>([
    'engine',
    'movement_step',
    'edu_quiz',
    'music',
    'ui',
  ]),

  // Tebak Suara! 100% isolated quiz stage:
  // ONLY edu_quiz (clues, countdown, reveal, bird/animal/siren/engine previews), music & UI.
  // Background engines, sirens, screams, crashes, weapons & footsteps are HARD BLOCKED.
  play_guess_sound: new Set<AudioChannel>([
    'edu_quiz',
    'music',
    'ui',
  ]),
};

export interface AudioSandboxContextInput {
  mode: 'editor' | 'play';
  paused: boolean;
  guessSoundActive?: boolean;
  eduCleanActive?: boolean;
  runActive?: boolean;
}

/** Deterministic resolver returning the single active AudioSandboxScope for the current frame. */
export function resolveAudioSandboxScope(input: AudioSandboxContextInput): AudioSandboxScope {
  if (input.mode !== 'play') return 'editor';
  if (input.paused) return 'paused';
  if (input.guessSoundActive) return 'play_guess_sound';
  if (input.eduCleanActive) return 'play_edu_clean';
  if (input.runActive) return 'play_auto_run';
  return 'play_free';
}

export function isChannelAllowedInScope(
  scope: AudioSandboxScope,
  channel: AudioChannel,
): boolean {
  return SCOPE_ALLOWED_CHANNELS[scope].has(channel);
}

export function getAllowedChannels(scope: AudioSandboxScope): AudioChannel[] {
  return ALL_AUDIO_CHANNELS.filter((ch) => SCOPE_ALLOWED_CHANNELS[scope].has(ch));
}

export function getBlockedChannels(scope: AudioSandboxScope): AudioChannel[] {
  return ALL_AUDIO_CHANNELS.filter((ch) => !SCOPE_ALLOWED_CHANNELS[scope].has(ch));
}

/** Human-readable Indonesian label for optional debug/toast reporting. */
export function getSandboxScopeLabel(scope: AudioSandboxScope): string {
  switch (scope) {
    case 'editor':
      return 'Editor (Hening)';
    case 'paused':
      return 'Dijeda (Hening)';
    case 'play_guess_sound':
      return 'Tebak Suara (Terisolasi)';
    case 'play_edu_clean':
      return 'Edukasi Bersih (Tanpa Sirine/Teriakan)';
    case 'play_auto_run':
      return 'Auto-Run';
    case 'play_free':
      return 'Bermain Bebas';
  }
}
