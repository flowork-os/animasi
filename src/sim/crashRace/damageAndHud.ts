import { SHOW_INTRO_GUESS_SEC } from '../showEngagement.ts';
import { buildCrashEduHudPayload, buildCrashEduPromptAndCta } from './eduEngine.ts';
import type {
  CrashDamageStage,
  CrashEvent,
  CrashRaceHudSnapshot,
  CrashRacePlan,
  CrashRaceState,
  CrashRacerState,
} from './types.ts';

export const CRASH_COUNTDOWN_SEC = 3.0;
export const CRASH_SLOWMO_HOLD_SEC = 1.65;

export function classifyCrashDamageStage(damage: number): CrashDamageStage {
  if (damage >= 1) return 'exploded';
  if (damage >= 0.68) return 'burning';
  if (damage >= 0.35) return 'smoking';
  return 'intact';
}

export function setCrashCallout(
  s: CrashRaceState,
  text: string,
  color: string,
  sec = 2.0,
): void {
  s.calloutText = text;
  s.calloutColor = color;
  s.calloutTimer = sec;
}

export function triggerCrashStunt(
  s: CrashRaceState,
  r: CrashRacerState,
  plan: CrashRacePlan,
  events: CrashEvent[],
): void {
  r.stuntTriggered = true;
  r.airborne = true;
  r.y = Math.max(r.y, 0.8);
  const lateralSign = r.x >= 0 ? -1 : 1;
  if (r.crashKind === 'flip_launch') {
    r.vy = 14.5;
    r.vx = lateralSign * 4.5;
    r.pitchVel = 7.4;
    r.rollVel = lateralSign * 5.2;
  } else if (r.crashKind === 'barrel_roll') {
    r.vy = 11.2;
    r.vx = lateralSign * 6.2;
    r.rollVel = lateralSign * 11.5;
    r.yawVel = lateralSign * 2.2;
  } else {
    r.vy = 8.4;
    r.vx = lateralSign * 7.5;
    r.rollVel = lateralSign * 7.8;
    r.yawVel = lateralSign * 4.8;
  }
  r.impactFlash = 1;
  s.slowMoTimer = CRASH_SLOWMO_HOLD_SEC;
  s.focusSlotIndex = r.slotIndex;
  s.cameraShake = Math.max(s.cameraShake, 0.85);
  events.push({ type: 'crash_flip', slotIndex: r.slotIndex, label: r.label, kind: r.crashKind });
  setCrashCallout(
    s,
    plan.lang === 'id' ? `TERBALIK! ${r.label}` : `CRASH! ${r.label}`,
    '#f97316',
    2.2,
  );
}

export function applyCrashDamage(
  s: CrashRaceState,
  r: CrashRacerState,
  add: number,
  plan: CrashRacePlan,
  events: CrashEvent[],
): void {
  const prevStage = r.stage;
  r.damage = Math.min(1.1, r.damage + add);
  r.stage = classifyCrashDamageStage(r.damage);
  r.fireIntensity =
    r.stage === 'burning' || r.stage === 'exploded' ? Math.min(1, (r.damage - 0.55) / 0.45) : 0;
  if (r.damage >= 0.4 && r.wheelsLost < 1) r.wheelsLost = 1;
  if (r.damage >= 0.78 && r.wheelsLost < 2) r.wheelsLost = 2;

  if (prevStage === 'intact' && r.stage === 'smoking') {
    events.push({ type: 'vehicle_smoking', slotIndex: r.slotIndex, label: r.label });
  } else if (prevStage !== 'burning' && r.stage === 'burning') {
    events.push({ type: 'vehicle_burning', slotIndex: r.slotIndex, label: r.label });
    setCrashCallout(s, plan.lang === 'id' ? `TERBAKAR! ${r.label}` : `FIRE! ${r.label}`, '#ef4444', 2.0);
  } else if (prevStage !== 'exploded' && r.stage === 'exploded') {
    r.crashed = true;
    r.vy = Math.max(r.vy, 7.5);
    s.cameraShake = 1;
    s.slowMoTimer = Math.max(s.slowMoTimer, 1.35);
    s.focusSlotIndex = r.slotIndex;
    events.push({ type: 'vehicle_exploded', slotIndex: r.slotIndex, label: r.label });
    setCrashCallout(s, plan.lang === 'id' ? `LEDAKAN! ${r.label}` : `BOOM! ${r.label}`, '#f43f5e', 2.2);
  }
}

export function buildCrashRaceHudSnapshot(
  plan: CrashRacePlan,
  state: CrashRaceState,
): CrashRaceHudSnapshot {
  const hero = state.racers[0];
  const standings = [...state.racers]
    .sort((a, b) => a.rank - b.rank)
    .map((r) => ({
      slotIndex: r.slotIndex,
      label: r.label,
      colorHex: r.colorHex,
      isHero: r.isHero,
      stage: r.stage,
      damagePct: Math.min(100, Math.round(r.damage * 100)),
      rank: r.rank,
      progress01: Math.max(0, Math.min(1, r.z / Math.max(1, plan.finishZ))),
    }));

  const { guessPrompt, endCta } = buildCrashEduPromptAndCta(plan, state);
  const edu = buildCrashEduHudPayload(plan, state);
  const cdOffset = plan.variant === 'edu' ? SHOW_INTRO_GUESS_SEC : 0;

  return {
    phase: state.phase,
    trackStyle: plan.trackStyle,
    lang: plan.lang,
    countdownValue: state.phase === 'countdown' ? Math.max(1, Math.ceil(cdOffset + CRASH_COUNTDOWN_SEC - state.elapsedSec)) : 0,
    slowMoActive: state.timeScale < 0.9,
    calloutText: state.calloutTimer > 0 ? state.calloutText : '',
    calloutColor: state.calloutColor,
    rescueActive: state.rescueActive,
    winnerLabel: state.winnerLabel,
    heroDamagePct: Math.min(100, Math.round((hero?.damage ?? 0) * 100)),
    heroStage: hero?.stage ?? 'intact',
    heroRank: hero?.rank ?? 1,
    standings,
    variant: plan.variant ?? 'stunt',
    edu,
    guessPrompt,
    endCta,
  };
}
