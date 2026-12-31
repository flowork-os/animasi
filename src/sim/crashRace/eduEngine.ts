import { buildEndCtaText, buildGuessPrompt, type EndCtaText, type ShowGuessPrompt } from '../showEngagement.ts';
import { applyCrashDamage, setCrashCallout, triggerCrashStunt } from './damageAndHud.ts';
import type { CrashEduHudPayload, CrashEduQuestion } from './eduTypes.ts';
import type { CrashEvent, CrashRacePlan, CrashRaceState, CrashRacerState } from './types.ts';

export const CRASH_EDU_TURBO_SEC = 2.6;
export const CRASH_EDU_TURBO_BONUS = 18.0;

export function getActiveEduQuestion(
  plan: CrashRacePlan,
  state: CrashRaceState,
): CrashEduQuestion | null {
  const qs = plan.eduQuestions;
  if (!qs || qs.length === 0) return null;
  const leadZ = Math.max(...state.racers.map((r) => r.z), 0);
  for (const q of qs) {
    if (leadZ <= q.z + 10) return q;
  }
  return qs[qs.length - 1];
}

export function resolveEduCheckpointGuidance(
  plan: CrashRacePlan,
  state: CrashRaceState,
  racer: CrashRacerState,
  defaultGoalX: number,
): number {
  if (plan.variant !== 'edu' || !plan.eduQuestions || racer.crashed || racer.finished) {
    return defaultGoalX;
  }
  const upcoming = plan.eduQuestions.find((q) => !racer.answeredCheckpoints.includes(q.index) && q.z >= racer.z - 2);
  if (!upcoming) return defaultGoalX;
  const dist = upcoming.z - racer.z;
  if (dist > 62) return defaultGoalX;

  const isSurvivor = plan.racers[racer.slotIndex]?.crashTriggerZ === null;
  const correctGate = upcoming.gates.find((g) => g.isCorrect);
  const wrongGates = upcoming.gates.filter((g) => !g.isCorrect);
  const chosenGate = isSurvivor
    ? correctGate
    : (wrongGates[(racer.slotIndex + upcoming.index) % Math.max(1, wrongGates.length)] ?? correctGate);

  return chosenGate ? chosenGate.laneX : defaultGoalX;
}

export function resolveEduGateCrossings(
  state: CrashRaceState,
  racer: CrashRacerState,
  prevZ: number,
  plan: CrashRacePlan,
  events: CrashEvent[],
): void {
  if (plan.variant !== 'edu' || !plan.eduQuestions || racer.crashed) return;

  for (const q of plan.eduQuestions) {
    if (racer.answeredCheckpoints.includes(q.index)) continue;
    if (prevZ <= q.z && racer.z > q.z) {
      racer.answeredCheckpoints.push(q.index);
      let picked = q.gates[1];
      let bestDist = Infinity;
      for (const g of q.gates) {
        const d = Math.abs(racer.x - g.laneX);
        if (d < bestDist) {
          bestDist = d;
          picked = g;
        }
      }
      const lbl = plan.lang === 'id' ? picked.labelId : picked.labelEn;
      if (picked.isCorrect) {
        racer.eduCorrect += 1;
        racer.turboTimer = CRASH_EDU_TURBO_SEC;
        racer.vz = Math.max(racer.vz + 10, (plan.racers[racer.slotIndex]?.baseSpeed ?? 46) + CRASH_EDU_TURBO_BONUS);
        racer.impactFlash = 0.85;
        state.cameraShake = Math.max(state.cameraShake, 0.25);
        state.lastEduResult = 'correct';
        state.lastEduResultText = plan.lang === 'id' ? `BENAR! ${lbl} · TURBO!` : `RIGHT! ${lbl} · TURBO!`;
        state.lastEduResultColor = '#22c55e';
        events.push({
          type: 'edu_correct',
          slotIndex: racer.slotIndex,
          label: racer.label,
          questionIndex: q.index,
          chosenLabel: lbl,
          audioUrl: plan.lang === 'id' ? picked.audioUrlId : picked.audioUrlEn,
        });
        if (racer.isHero || state.focusSlotIndex === racer.slotIndex) {
          setCrashCallout(state, state.lastEduResultText, '#22c55e', 2.0);
        }
      } else {
        racer.eduWrong += 1;
        state.lastEduResult = 'wrong';
        state.lastEduResultText = plan.lang === 'id' ? `SALAH! ${lbl}` : `WRONG! ${lbl}`;
        state.lastEduResultColor = '#ef4444';
        events.push({
          type: 'edu_wrong',
          slotIndex: racer.slotIndex,
          label: racer.label,
          questionIndex: q.index,
          chosenLabel: lbl,
          audioUrl: plan.lang === 'id' ? picked.audioUrlId : picked.audioUrlEn,
        });
        applyCrashDamage(state, racer, 0.42, plan, events);
        if (!racer.stuntTriggered && q.index >= Math.max(0, plan.eduQuestions.length - 2)) {
          triggerCrashStunt(state, racer, plan, events);
        } else {
          racer.vz *= 0.62;
          racer.impactFlash = 0.9;
          state.cameraShake = Math.max(state.cameraShake, 0.52);
          setCrashCallout(state, state.lastEduResultText, '#ef4444', 1.8);
        }
      }
    }
  }
}

export function buildCrashEduPromptAndCta(
  plan: CrashRacePlan,
  state: CrashRaceState,
): { guessPrompt: ShowGuessPrompt | null; endCta: EndCtaText | null } {
  if (plan.variant !== 'edu') return { guessPrompt: null, endCta: null };
  const isId = plan.lang === 'id';
  let guessPrompt: ShowGuessPrompt | null = null;

  if (state.phase === 'intro_guess') {
    const firstQ = plan.eduQuestions?.[0];
    const base = buildGuessPrompt(
      plan.racers.slice(0, 3).map((r) => ({ label: r.label, colorHex: r.colorHex, assetId: r.assetId })),
      plan.lang,
      'win',
    );
    guessPrompt = firstQ
      ? {
          title: isId
            ? `TEBAK! ${firstQ.shortPromptId} & SIAPA MENANG?`
            : `GUESS! ${firstQ.shortPromptEn} & WHO WINS?`,
          subtitle: isId
            ? 'Pilih: LIKE • SUBSCRIBE • KOMEN'
            : 'Pick: LIKE • SUBSCRIBE • COMMENT',
          choices: base.choices,
        }
      : base;
  }

  const endCta = state.phase === 'finale' ? buildEndCtaText(plan.lang) : null;
  return { guessPrompt, endCta };
}

export function buildCrashEduHudPayload(
  plan: CrashRacePlan,
  state: CrashRaceState,
): CrashEduHudPayload | undefined {
  if (plan.variant !== 'edu' || !plan.eduQuestions || plan.eduQuestions.length === 0) return undefined;
  const activeQ = getActiveEduQuestion(plan, state);
  const hero = state.racers[0];
  const revealed = Boolean(activeQ && hero && hero.answeredCheckpoints.includes(activeQ.index));
  return {
    category: plan.eduCategory ?? 'mixed',
    currentIndex: (activeQ?.index ?? 0) + 1,
    totalQuestions: plan.eduQuestions.length,
    activeQuestion: activeQ,
    heroCorrect: hero?.eduCorrect ?? 0,
    heroWrong: hero?.eduWrong ?? 0,
    heroTurboActive: (hero?.turboTimer ?? 0) > 0,
    lastResult: state.lastEduResult,
    lastResultText: state.lastEduResultText,
    lastResultColor: state.lastEduResultColor,
    gates: activeQ
      ? activeQ.gates.map((g) => ({
          laneIndex: g.laneIndex,
          label: plan.lang === 'id' ? g.labelId : g.labelEn,
          colorHex: g.colorHex,
          badge: g.action === 'comment' ? (plan.lang === 'id' ? 'KOMEN' : 'COMMENT') : g.action === 'like' ? 'LIKE' : 'SUBSCRIBE',
          isCorrect: g.isCorrect,
          revealed,
        }))
      : [],
  };
}
