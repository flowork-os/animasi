import { ALPHABET_LETTERS } from '../pluggable.ts';

export interface AzTourStep {
  letter: string;
  wordLabel?: string;
  wordIndex?: number;
  letterIndexInWord?: number;
  wordLen?: number;
}

export interface ParsedAzTourInput {
  mode: 'full_az' | 'custom';
  words: string[];
  steps: AzTourStep[];
  summaryLabel: string;
}

/**
 * Parses optional custom A–Z input (comma/newline/semicolon separated).
 * - Empty input -> default full A -> Z sequence.
 * - Single letters (e.g. "A, C, E, Z") -> custom letter route in order.
 * - Words (e.g. "apel, jeruk, budi") -> visits every letter of each word in order, preserving word context.
 */
export function parseCustomAzTourInput(rawInput?: string | null): ParsedAzTourInput {
  const cleanedRaw = String(rawInput ?? '').trim();
  if (!cleanedRaw) {
    return {
      mode: 'full_az',
      words: [],
      steps: ALPHABET_LETTERS.map((letter) => ({ letter })),
      summaryLabel: 'A → Z',
    };
  }

  const tokens = cleanedRaw
    .split(/[\n,;]+/)
    .map((part) => part.toUpperCase().replace(/[^A-Z]/g, '').trim())
    .filter((part) => part.length > 0)
    .slice(0, 12);

  if (tokens.length === 0) {
    return {
      mode: 'full_az',
      words: [],
      steps: ALPHABET_LETTERS.map((letter) => ({ letter })),
      summaryLabel: 'A → Z',
    };
  }

  const steps: AzTourStep[] = [];
  const allSingleLetters = tokens.every((t) => t.length === 1);

  tokens.forEach((word, wIdx) => {
    const chars = [...word].slice(0, 14);
    chars.forEach((letter, cIdx) => {
      if (steps.length >= 36) return;
      steps.push(
        allSingleLetters
          ? { letter }
          : {
              letter,
              wordLabel: word,
              wordIndex: wIdx,
              letterIndexInWord: cIdx,
              wordLen: chars.length,
            },
      );
    });
  });

  if (steps.length === 0) {
    return {
      mode: 'full_az',
      words: [],
      steps: ALPHABET_LETTERS.map((letter) => ({ letter })),
      summaryLabel: 'A → Z',
    };
  }

  const summaryLabel = allSingleLetters
    ? steps.map((s) => s.letter).join(' → ')
    : tokens.join(' · ');

  return {
    mode: 'custom',
    words: tokens,
    steps,
    summaryLabel,
  };
}
