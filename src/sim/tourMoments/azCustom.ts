import { ALPHABET_LETTERS } from '../pluggable.ts';
import type { Waypoint } from '../types.ts';
import type { TourMomentKind } from './defs.ts';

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
      if (steps.length >= 60) return;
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

/**
 * Computes a straight, map-safe interlude segment right after a completed custom word
 * so the Word Complete subtitle, Car Wash, Bridge Count, and Pattern Train sit cleanly
 * on the actual driving route without overlapping props or going out of bounds.
 */
export function buildWordInterludeSegment(
  lastPos: { x: number; y: number; z: number },
  nextHintPos: { x: number; z: number },
  wordIndex: number,
  wordTotal: number,
  safeHalfM = 128,
): { start: Waypoint; end: Waypoint; kinds: TourMomentKind[] } {
  const isLast = wordIndex === wordTotal - 1;
  const interludeLen = isLast ? 94 : 68;
  const gapStart = 8;

  // Bias direction softly toward center when near map edges so every prop stays on dry open ground
  const toNextX = nextHintPos.x - lastPos.x;
  const toNextZ = nextHintPos.z - lastPos.z;
  const nextLen = Math.hypot(toNextX, toNextZ) || 1;
  let ux = toNextX / nextLen;
  let uz = toNextZ / nextLen;

  const projectedEndX = lastPos.x + ux * (gapStart + interludeLen);
  const projectedEndZ = lastPos.z + uz * (gapStart + interludeLen);
  if (Math.abs(projectedEndX) > safeHalfM || Math.abs(projectedEndZ) > safeHalfM) {
    const toCenterX = -lastPos.x;
    const toCenterZ = -lastPos.z;
    const cLen = Math.hypot(toCenterX, toCenterZ);
    if (cLen > 1) {
      ux = toCenterX / cLen;
      uz = toCenterZ / cLen;
    } else {
      ux = Math.cos(wordIndex * 2.1);
      uz = Math.sin(wordIndex * 2.1);
    }
  }

  const start: Waypoint = {
    x: lastPos.x + ux * gapStart,
    y: lastPos.y,
    z: lastPos.z + uz * gapStart,
  };
  const end: Waypoint = {
    x: Math.max(-safeHalfM, Math.min(safeHalfM, start.x + ux * interludeLen)),
    y: lastPos.y,
    z: Math.max(-safeHalfM, Math.min(safeHalfM, start.z + uz * interludeLen)),
  };

  // Alternate Car Wash & Bridge Count order between words so kids never get bored!
  const kinds: TourMomentKind[] = isLast
    ? ['word_complete', 'car_wash', 'bridge_count', 'pattern_train']
    : wordIndex % 2 === 0
      ? ['word_complete', 'car_wash', 'bridge_count']
      : ['word_complete', 'bridge_count', 'car_wash'];

  return { start, end, kinds };
}
