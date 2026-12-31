import type { EngageAction } from '../showEngagement.ts';

export type CrashRaceVariant = 'stunt' | 'edu';

export type CrashEduCategory = 'mixed' | 'number' | 'letter' | 'color' | 'shape';

export type CrashEduSpecificCategory = Exclude<CrashEduCategory, 'mixed'>;

export interface CrashEduGateOption {
  laneIndex: 0 | 1 | 2;
  laneX: number;
  value: string;
  labelId: string;
  labelEn: string;
  colorHex: string;
  propId: 'number_block' | 'letter_block' | 'shape_block' | 'color_tunnel';
  variantId?: string;
  isCorrect: boolean;
  action: EngageAction;
  audioUrlId: string;
  audioUrlEn: string;
}

export interface CrashEduQuestion {
  index: number;
  z: number;
  category: CrashEduSpecificCategory;
  targetValue: string;
  promptId: string;
  promptEn: string;
  shortPromptId: string;
  shortPromptEn: string;
  targetColorHex: string;
  targetAudioUrlId: string;
  targetAudioUrlEn: string;
  introAudioUrlId: string;
  introAudioUrlEn: string;
  gates: [CrashEduGateOption, CrashEduGateOption, CrashEduGateOption];
}

export interface CrashEduHudPayload {
  category: CrashEduCategory;
  currentIndex: number;
  totalQuestions: number;
  activeQuestion: CrashEduQuestion | null;
  heroCorrect: number;
  heroWrong: number;
  heroTurboActive: boolean;
  lastResult: 'none' | 'correct' | 'wrong';
  lastResultText: string;
  lastResultColor: string;
  gates: Array<{
    laneIndex: 0 | 1 | 2;
    label: string;
    colorHex: string;
    badge: string;
    isCorrect: boolean;
    revealed: boolean;
  }>;
}
