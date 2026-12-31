import { SHOW_INTRO_GUESS_SEC } from '../showEngagement.ts';
import {
  applyCrashDamage,
  CRASH_COUNTDOWN_SEC,
  setCrashCallout,
  triggerCrashStunt,
} from './damageAndHud.ts';
import {
  CRASH_EDU_TURBO_BONUS,
  resolveEduCheckpointGuidance,
  resolveEduGateCrossings,
} from './eduEngine.ts';
import {
  dampAngle,
  dampValue,
  resolveRacerHazardHits,
  stepFlyingHazards,
} from './hazardPhysics.ts';
import {
  findCrossedCrashRamp,
  getHazardLength,
  sampleCrashTrackElevation,
  sampleCrashTrackSlopeRad,
} from './planner.ts';
import type {
  CrashEvent,
  CrashHazardRuntime,
  CrashRacePlan,
  CrashRaceState,
  CrashRacerState,
} from './types.ts';

const GRAVITY = 26;
const SLOWMO_SCALE = 0.35;

export function createCrashRaceState(plan: CrashRacePlan, loopCount = 0): CrashRaceState {
  const racers: CrashRacerState[] = plan.racers.map((rp, idx) => ({
    slotIndex: rp.slotIndex,
    assetId: rp.assetId,
    label: rp.label,
    colorHex: rp.colorHex,
    isHero: rp.isHero,
    x: rp.laneOffset,
    y: 0,
    z: plan.variant === 'edu' ? 0 : (idx % 2 === 0 ? 0 : -5.5),
    vx: 0, vy: 0, vz: 0,
    pitchRad: 0, rollRad: 0, yawRad: 0,
    pitchVel: 0, rollVel: 0, yawVel: 0,
    speed: 0,
    airborne: false,
    damage: 0,
    stage: 'intact',
    fireIntensity: 0,
    wheelsLost: 0,
    crashed: false,
    finished: false,
    finishTimeSec: null,
    stuntTriggered: false,
    impactFlash: 0,
    rank: idx + 1,
    crashKind: rp.crashKind,
    turboTimer: 0,
    eduCorrect: 0,
    eduWrong: 0,
    answeredCheckpoints: [],
  }));

  const hazardStates: CrashHazardRuntime[] = plan.hazards.map((hz) => ({
    id: hz.id,
    hit: false,
    hitTimeSec: 0,
    x: hz.laneX,
    y: 0,
    z: hz.z,
    vx: 0, vy: 0, vz: 0,
    rotX: 0, rotY: 0, rotZ: 0,
    spinX: 0, spinZ: 0,
  }));

  const isEdu = plan.variant === 'edu';
  return {
    phase: isEdu ? 'intro_guess' : 'countdown',
    elapsedSec: 0,
    simTimeSec: 0,
    countdownLast: 0,
    slowMoTimer: 0,
    timeScale: 1,
    focusSlotIndex: 0,
    cameraShake: 0,
    calloutText: plan.lang === 'id' ? 'BERSIAP BALAPAN!' : 'GET READY!',
    calloutColor: '#facc15',
    calloutTimer: 1.5,
    rescueActive: false,
    rescueProgress01: 0,
    winnerSlot: null,
    winnerLabel: '',
    loopCount,
    announcedQuestions: [],
    lastEduResult: 'none',
    lastEduResultText: '',
    lastEduResultColor: '#22c55e',
    racers,
    hazardStates,
  };
}

export function stepCrashRace(
  prev: CrashRaceState,
  plan: CrashRacePlan,
  dtRaw: number,
): { state: CrashRaceState; events: CrashEvent[] } {
  const dt = Math.max(0, Math.min(0.05, dtRaw));
  const events: CrashEvent[] = [];
  const next: CrashRaceState = {
    ...prev,
    elapsedSec: prev.elapsedSec + dt,
    announcedQuestions: [...prev.announcedQuestions],
    racers: prev.racers.map((r) => ({ ...r, answeredCheckpoints: [...r.answeredCheckpoints] })),
    hazardStates: prev.hazardStates.map((h) => ({ ...h })),
  };

  if (next.calloutTimer > 0) next.calloutTimer = Math.max(0, next.calloutTimer - dt);
  next.cameraShake = dampValue(next.cameraShake, 0, 3.8, dt);

  if (next.phase === 'intro_guess') {
    if (next.elapsedSec >= SHOW_INTRO_GUESS_SEC) {
      next.phase = 'countdown';
    }
    return { state: next, events };
  }

  if (next.phase === 'countdown') {
    const startOffset = plan.variant === 'edu' ? SHOW_INTRO_GUESS_SEC : 0;
    const remain = startOffset + CRASH_COUNTDOWN_SEC - next.elapsedSec;
    const tick = remain > 2 ? 3 : remain > 1 ? 2 : remain > 0 ? 1 : 0;
    if (tick > 0 && tick !== next.countdownLast) {
      next.countdownLast = tick;
      events.push({ type: 'countdown_tick', value: tick as 1 | 2 | 3 });
      setCrashCallout(next, String(tick), '#facc15', 0.9);
    }
    if (next.elapsedSec >= startOffset + CRASH_COUNTDOWN_SEC) {
      next.phase = 'racing';
      events.push({ type: 'race_start' });
      setCrashCallout(next, plan.lang === 'id' ? 'GASSS! MULAI!' : 'GO! RACE!', '#22c55e', 1.4);
      if (plan.variant === 'edu' && plan.eduQuestions?.[0] && !next.announcedQuestions.includes(0)) {
        const q0 = plan.eduQuestions[0];
        next.announcedQuestions.push(0);
        events.push({
          type: 'edu_question',
          questionIndex: 0,
          prompt: plan.lang === 'id' ? q0.promptId : q0.promptEn,
          audioUrl: plan.lang === 'id' ? q0.targetAudioUrlId : q0.targetAudioUrlEn,
          phraseAudioUrl: plan.lang === 'id' ? q0.introAudioUrlId : q0.introAudioUrlEn,
        });
      }
    }
    return { state: next, events };
  }

  let targetScale = 1;
  if (next.slowMoTimer > 0) {
    next.slowMoTimer = Math.max(0, next.slowMoTimer - dt);
    targetScale = SLOWMO_SCALE;
    if (next.phase !== 'finale') next.phase = 'crash_slowmo';
  } else if (next.phase === 'crash_slowmo') {
    next.phase = 'racing';
  }
  next.timeScale = dampValue(next.timeScale, targetScale, 8.5, dt);

  const simDt = dt * next.timeScale;
  next.simTimeSec += simDt;
  stepFlyingHazards(next.hazardStates, simDt);

  const maxLaneX = plan.laneHalfWidth - 1.2;

  for (const r of next.racers) {
    const rp = plan.racers[r.slotIndex];
    r.impactFlash = Math.max(0, r.impactFlash - dt * 2.5);
    const prevZ = r.z;

    if (r.crashed) {
      r.vz *= Math.exp(-1.5 * simDt);
      r.vx *= Math.exp(-2.0 * simDt);
      r.z += r.vz * simDt;
      r.x = Math.max(-maxLaneX - 1.5, Math.min(maxLaneX + 1.5, r.x + r.vx * simDt));
      const gY = sampleCrashTrackElevation(plan, r.x, r.z);
      if (r.airborne) {
        r.vy -= GRAVITY * simDt;
        r.y += r.vy * simDt;
        r.pitchRad += r.pitchVel * simDt;
        r.rollRad += r.rollVel * simDt;
        r.yawRad += r.yawVel * simDt;
        if (r.vy <= 0 && r.y <= gY) {
          r.y = gY; r.airborne = false; r.vy = 0;
          r.pitchVel *= 0.18; r.rollVel *= 0.18; r.yawVel *= 0.18;
        }
      } else {
        const restRoll = Math.round(r.rollRad / Math.PI) * Math.PI;
        r.rollRad = dampValue(r.rollRad, restRoll, 6.5, simDt);
        r.pitchRad = dampValue(r.pitchRad, sampleCrashTrackSlopeRad(plan, r.x, r.z) * 0.5, 6.5, simDt);
        r.y = Math.max(gY, dampValue(r.y, gY, 18, simDt));
      }
      r.speed = Math.hypot(r.vx, r.vz);
      continue;
    }

    if (r.turboTimer > 0) r.turboTimer = Math.max(0, r.turboTimer - simDt);
    const turboBoost = r.turboTimer > 0 ? CRASH_EDU_TURBO_BONUS : 0;
    const targetSpeed = r.finished ? 14 : (rp.baseSpeed + turboBoost) * (r.stage === 'burning' ? 0.72 : 1);
    r.vz = dampValue(r.vz, targetSpeed, 4.4, simDt);
    r.speed = Math.max(0, r.vz);

    if (!r.stuntTriggered && !r.finished) {
      const weave = plan.variant === 'edu' ? 0 : Math.sin(next.simTimeSec * 1.15 + r.slotIndex * 2.1) * 1.4;
      const baseGoalX = Math.max(-maxLaneX, Math.min(maxLaneX, rp.laneOffset + weave));
      const goalX = resolveEduCheckpointGuidance(plan, next, r, baseGoalX);
      r.vx = dampValue(r.vx, (goalX - r.x) * (plan.variant === 'edu' ? 3.8 : 2.6), 5.5, simDt);
      r.yawRad = dampAngle(r.yawRad, Math.atan2(r.vx, Math.max(12, r.vz)), 8.5, simDt);
    }

    r.x = Math.max(-maxLaneX - 1.2, Math.min(maxLaneX + 1.2, r.x + r.vx * simDt));
    r.z += r.vz * simDt;

    resolveEduGateCrossings(next, r, prevZ, plan, events);

    const crossedRamp = !r.airborne ? findCrossedCrashRamp(plan, r.x, prevZ, r.z) : null;
    if (crossedRamp) {
      const exitSlope = Math.atan2((2 * crossedRamp.height) / getHazardLength(crossedRamp, plan), 1);
      r.airborne = true;
      r.y = Math.max(r.y, crossedRamp.height + 0.12);
      r.vy = Math.max(13.8, r.vz * Math.sin(exitSlope) * 0.72 + 5.2);
      r.pitchRad = exitSlope;
      r.pitchVel = 0.45;
      events.push({ type: 'ramp_launch', slotIndex: r.slotIndex, label: r.label });
    }

    resolveRacerHazardHits(next, r, plan, events);
    const groundY = sampleCrashTrackElevation(plan, r.x, r.z);
    const frontSlope = Math.max(
      sampleCrashTrackSlopeRad(plan, r.x, r.z),
      sampleCrashTrackSlopeRad(plan, r.x, r.z + 2.2),
    );

    if (rp.crashTriggerZ != null && !r.stuntTriggered && r.z >= rp.crashTriggerZ) {
      triggerCrashStunt(next, r, plan, events);
    }

    if (r.airborne) {
      r.vy -= GRAVITY * simDt;
      r.y += r.vy * simDt;
      r.pitchRad += r.pitchVel * simDt;
      r.rollRad += r.rollVel * simDt;
      r.yawRad += r.yawVel * simDt;
      if (r.vy <= 0 && r.y <= groundY) {
        r.y = groundY;
        const impact = Math.abs(r.vy);
        r.airborne = false; r.vy = 0; r.pitchVel = 0;
        if (r.stuntTriggered) {
          applyCrashDamage(next, r, impact > 14 ? 0.52 : 0.36, plan, events);
          r.vx *= 0.4; r.rollVel *= 0.25; r.yawVel *= 0.25;
          if (!r.crashed) { r.vy = impact * 0.28; r.airborne = r.vy > 2.4; }
        }
      }
    } else {
      // Strictly track ramp height & lift nose immediately so cars never clip into wedges!
      r.y = Math.max(groundY, 0);
      r.pitchRad = dampValue(r.pitchRad, frontSlope, 22, simDt);
      r.rollRad = dampValue(r.rollRad, r.stuntTriggered ? Math.round(r.rollRad / Math.PI) * Math.PI : 0, 8, simDt);
      if (r.stuntTriggered && r.damage >= 0.35) applyCrashDamage(next, r, simDt * 0.24, plan, events);
    }

    if (!r.finished && r.z >= plan.finishZ) {
      r.finished = true; r.finishTimeSec = next.elapsedSec;
      if (next.winnerSlot === null) {
        next.winnerSlot = r.slotIndex; next.winnerLabel = r.label;
        next.phase = 'finale'; next.rescueActive = true; next.slowMoTimer = 0;
        events.push({ type: 'race_finish', winnerLabel: r.label, winnerSlot: r.slotIndex }, { type: 'rescue_enter' });
        setCrashCallout(next, plan.lang === 'id' ? `JUARA: ${r.label}! TRUK PEMADAM OTW!` : `WINNER: ${r.label}! FIRE TRUCK OTW!`, '#22c55e', 5.0);
      }
    }
  }

  if (plan.variant === 'edu' && plan.eduQuestions) {
    const leadZ = Math.max(...next.racers.map((r) => r.z), 0);
    for (const q of plan.eduQuestions) {
      if (!next.announcedQuestions.includes(q.index) && leadZ >= q.z - 88) {
        next.announcedQuestions.push(q.index);
        events.push({
          type: 'edu_question',
          questionIndex: q.index,
          prompt: plan.lang === 'id' ? q.promptId : q.promptEn,
          audioUrl: plan.lang === 'id' ? q.targetAudioUrlId : q.targetAudioUrlEn,
          phraseAudioUrl: plan.lang === 'id' ? q.introAudioUrlId : q.introAudioUrlEn,
        });
      }
    }
  }

  if (next.rescueActive) next.rescueProgress01 = Math.min(1, next.rescueProgress01 + dt * 0.24);
  const ranked = [...next.racers].sort((a, b) =>
    a.finished && b.finished ? (a.finishTimeSec ?? 999) - (b.finishTimeSec ?? 999) : a.finished ? -1 : b.finished ? 1 : b.z - a.z,
  );
  ranked.forEach((rr, idx) => { next.racers[rr.slotIndex].rank = idx + 1; });
  if (next.phase !== 'finale' && next.slowMoTimer <= 0) next.focusSlotIndex = ranked[0]?.slotIndex ?? 0;

  return { state: next, events };
}
