/**
 * Pure simulation engine for `edu_math_race` ("Balapan Matematika").
 * Zero three/DOM/React imports.
 */

export type MathOp = '+' | '-';

export interface MathRaceQuestion {
  index: number;
  a: number;
  b: number;
  op: MathOp;
  answer: number;
  options: [number, number, number];
  correctSlot: 0 | 1 | 2;
  promptText: string;
}

export interface MathRaceState {
  seed: number;
  questions: MathRaceQuestion[];
  currentIndex: number;
  score: number;
  progressM: number;
  finished: boolean;
}

function nextRand(state: { s: number }): number {
  state.s = (state.s * 1664525 + 1013904223) >>> 0;
  return state.s / 0x100000000;
}

export function generateMathRaceQuestions(
  count = 5,
  seed = 42,
  maxOperand = 10,
): MathRaceQuestion[] {
  const rng = { s: seed >>> 0 || 1 };
  const safeMax = Math.max(3, Math.min(20, Math.round(maxOperand)));
  const out: MathRaceQuestion[] = [];

  for (let i = 0; i < Math.max(1, count); i++) {
    const op: MathOp = nextRand(rng) < 0.65 ? '+' : '-';
    let a = 1 + Math.floor(nextRand(rng) * safeMax);
    let b = 1 + Math.floor(nextRand(rng) * safeMax);
    if (op === '-' && b > a) [a, b] = [b, a];
    const answer = op === '+' ? a + b : a - b;

    const distractors = new Set<number>();
    const deltas = [-2, -1, 1, 2, 3, -3];
    let guard = 0;
    while (distractors.size < 2 && guard < 24) {
      guard++;
      const d = deltas[Math.floor(nextRand(rng) * deltas.length)];
      const cand = answer + d;
      if (cand >= 0 && cand !== answer) distractors.add(cand);
    }
    while (distractors.size < 2) {
      distractors.add(answer + distractors.size + 1);
    }
    const dArr = Array.from(distractors);
    const correctSlot = (i % 3) as 0 | 1 | 2;
    const options: [number, number, number] = [0, 0, 0];
    let dIdx = 0;
    for (let s = 0; s < 3; s++) {
      options[s] = s === correctSlot ? answer : dArr[dIdx++];
    }

    out.push({
      index: i,
      a,
      b,
      op,
      answer,
      options,
      correctSlot,
      promptText: `${a} ${op} ${b} = ?`,
    });
  }
  return out;
}

export function createMathRaceState(count = 5, seed = 42, maxOperand = 10): MathRaceState {
  return {
    seed,
    questions: generateMathRaceQuestions(count, seed, maxOperand),
    currentIndex: 0,
    score: 0,
    progressM: 0,
    finished: false,
  };
}

export function submitMathRaceAnswer(state: MathRaceState, slot: 0 | 1 | 2): {
  next: MathRaceState;
  correct: boolean;
} {
  if (state.finished) return { next: state, correct: false };
  const q = state.questions[state.currentIndex];
  const correct = q ? slot === q.correctSlot : false;
  const nextIndex = state.currentIndex + 1;
  const finished = nextIndex >= state.questions.length;
  return {
    correct,
    next: {
      ...state,
      currentIndex: finished ? state.questions.length : nextIndex,
      score: state.score + (correct ? 1 : 0),
      progressM: state.progressM + (correct ? 24 : 8),
      finished,
    },
  };
}
