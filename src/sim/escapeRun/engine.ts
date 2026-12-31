import { SHOW_INTRO_GUESS_SEC } from '../showEngagement.ts';
import type { EscapeEvent, EscapeHazardState, EscapeRacerState, EscapeRunPlan, EscapeRunState } from './types.ts';
import { applyHazardInteractions, resolveChaserCrushedCallout, stepKnockedHazards } from './hazards.ts';

const GRAVITY = 24;
const COUNTDOWN_SEC = 3.0;

export function createEscapeRunState(plan: EscapeRunPlan, round = 1): EscapeRunState {
  const racers: EscapeRacerState[] = plan.racers.map((rp) => ({
    slotIndex: rp.slotIndex,
    x: rp.laneOffset,
    y: 0,
    z: 0,
    vy: 0,
    speed: 0,
    boostTimer: 0,
    pitchRad: 0,
    rollRad: 0,
    yawRad: 0,
    wobblePhase: rp.slotIndex * 1.3,
    status: 'running',
    finishRank: 0,
    crushSpinVel: 0,
    airborne: false,
  }));

  const hazardStates: EscapeHazardState[] = plan.hazards.map((h) => ({
    id: h.id,
    hit: false,
    x: h.laneOffset,
    y: 0,
    z: h.z,
    vx: 0,
    vy: 0,
    vz: 0,
    rotX: 0,
    rotZ: 0,
  }));

  return {
    round,
    phase: 'intro_guess',
    elapsedSec: 0,
    introLeft: SHOW_INTRO_GUESS_SEC,
    countdownLeft: COUNTDOWN_SEC,
    lastCountdownTick: 4,
    timeScale: 1,
    slowMoTimer: 0,
    cameraShake: 0,
    chaserCloseCooldown: 0,
    calloutText: '',
    calloutColor: '#facc15',
    calloutTimer: 0,
    racers,
    hazardStates,
    chaser: { z: -14.5, speed: 0, spinAngle: 0, bounceY: 0 },
  };
}

export function stepEscapeRun(
  prev: EscapeRunState,
  plan: EscapeRunPlan,
  rawDt: number,
): { state: EscapeRunState; events: EscapeEvent[] } {
  const dt = Math.max(0.001, Math.min(0.05, rawDt));
  const events: EscapeEvent[] = [];

  const next: EscapeRunState = {
    ...prev,
    elapsedSec: prev.elapsedSec + dt,
    cameraShake: Math.max(0, prev.cameraShake - dt * 2.4),
    chaserCloseCooldown: Math.max(0, prev.chaserCloseCooldown - dt),
    calloutTimer: Math.max(0, prev.calloutTimer - dt),
    racers: prev.racers.map((r) => ({ ...r })),
    hazardStates: prev.hazardStates.map((h) => ({ ...h })),
    chaser: { ...prev.chaser },
  };
  if (next.calloutTimer <= 0 && next.phase !== 'finale') {
    next.calloutText = '';
  }

  if (next.phase === 'intro_guess') {
    next.introLeft = Math.max(0, next.introLeft - dt);
    if (next.introLeft <= 0) {
      next.phase = 'countdown';
      next.calloutText = plan.lang === 'id' ? 'SIAP LARI!' : 'GET READY!';
      next.calloutColor = '#facc15';
      next.calloutTimer = 1.1;
    }
    return { state: next, events };
  }

  if (next.phase === 'countdown') {
    next.countdownLeft = Math.max(0, next.countdownLeft - dt);
    const tick = Math.ceil(next.countdownLeft);
    if (tick >= 1 && tick <= 3 && tick < next.lastCountdownTick) {
      next.lastCountdownTick = tick;
      events.push({ type: 'countdown_tick', value: tick as 1 | 2 | 3 });
    }
    if (next.countdownLeft <= 0) {
      next.phase = 'running';
      next.calloutText = plan.lang === 'id' ? 'LARI!' : 'RUN!';
      next.calloutColor = '#22c55e';
      next.calloutTimer = 1.2;
      next.chaser.speed = 23.5;
      events.push({ type: 'escape_start' });
    }
    return { state: next, events };
  }

  if (next.slowMoTimer > 0) {
    next.slowMoTimer = Math.max(0, next.slowMoTimer - dt);
    next.timeScale = next.slowMoTimer > 0 ? 0.35 : 1;
    if (next.slowMoTimer === 0 && next.phase === 'slowmo') {
      next.phase = 'running';
    }
  } else {
    next.timeScale = 1;
  }

  const simDt = dt * next.timeScale;
  const specMap = new Map(plan.hazards.map((h) => [h.id, h]));

  stepKnockedHazards(next.hazardStates, GRAVITY, simDt);

  if (next.phase !== 'finale') {
    const progress01 = Math.max(0, Math.min(1, next.chaser.z / plan.finishZ));
    const runningRacers = next.racers.filter((r) => r.status === 'running');
    const packRearZ = runningRacers.length > 0 ? Math.min(...runningRacers.map((r) => r.z)) : next.chaser.z + 14;
    const chaserGap = packRearZ - next.chaser.z;
    const rubberBand = chaserGap > 17 ? (chaserGap - 17) * 1.45 : 0;
    const targetChaserSpeed = 26.0 + progress01 * 9.5 + (next.round - 1) * 1.2 + rubberBand;
    next.chaser.speed += (targetChaserSpeed - next.chaser.speed) * Math.min(1, simDt * 2.4);
    next.chaser.z += next.chaser.speed * simDt;
    next.chaser.spinAngle += (next.chaser.speed * simDt) / plan.chaserRadius;
    next.chaser.bounceY =
      Math.abs(Math.sin(next.chaser.spinAngle * 2.0)) * (plan.chaserKind === 'physics_ball' ? 0.55 : 0.2);
  }

  let finishedCount = next.racers.filter((r) => r.status === 'escaped').length;
  let nearestRunningGap = Infinity;

  for (const r of next.racers) {
    const rp = plan.racers[r.slotIndex];
    if (r.status === 'crushed') {
      r.vy -= GRAVITY * simDt;
      r.y = Math.max(0, r.y + r.vy * simDt);
      r.z += r.speed * simDt;
      r.speed *= Math.max(0, 1 - simDt * 2.1);
      r.rollRad += r.crushSpinVel * simDt;
      r.pitchRad = Math.min(Math.PI, r.pitchRad + r.crushSpinVel * 0.55 * simDt);
      if (r.y <= 0 && r.vy < 0) {
        r.vy = -r.vy * 0.3;
        r.crushSpinVel *= 0.72;
      }
      continue;
    }

    if (r.status === 'escaped') {
      r.speed = Math.max(4, r.speed - simDt * 12);
      r.z += r.speed * simDt;
      r.pitchRad *= Math.max(0, 1 - simDt * 5);
      r.rollRad *= Math.max(0, 1 - simDt * 5);
      continue;
    }

    r.boostTimer = Math.max(0, r.boostTimer - simDt);
    const wave = Math.sin(next.elapsedSec * 1.9 + r.wobblePhase) * 0.9;
    const targetSpeed = rp.baseSpeed + (r.boostTimer > 0 ? 11.5 : 0) + wave;
    r.speed += (targetSpeed - r.speed) * Math.min(1, simDt * 3.0);
    r.z += r.speed * simDt;
    r.x += (rp.laneOffset - r.x) * Math.min(1, simDt * 3.2);

    const { groundH, onWobbleBridge } = applyHazardInteractions(r, next, specMap, events);

    if (r.airborne || r.y > groundH) {
      r.vy -= GRAVITY * simDt;
      r.y += r.vy * simDt;
      if (r.y <= groundH) {
        r.y = groundH;
        r.vy = 0;
        r.airborne = false;
        r.pitchRad = 0;
      } else {
        r.pitchRad += (-Math.max(-0.35, Math.min(0.35, r.vy * 0.03)) - r.pitchRad) * Math.min(1, simDt * 6);
      }
    } else {
      r.y = groundH;
      r.pitchRad *= Math.max(0, 1 - simDt * 6);
    }
    if (!onWobbleBridge) {
      r.rollRad *= Math.max(0, 1 - simDt * 6);
    }

    const gap = r.z - (next.chaser.z + plan.chaserRadius * 0.72);
    nearestRunningGap = Math.min(nearestRunningGap, gap);
    if (gap <= 0 && r.y < plan.chaserRadius * 1.15) {
      r.status = 'crushed';
      r.vy = 11.2;
      r.speed = Math.max(12, next.chaser.speed * 0.82);
      r.crushSpinVel = (r.slotIndex % 2 === 0 ? 1 : -1) * 7.2;
      next.slowMoTimer = 1.65;
      next.phase = 'slowmo';
      next.timeScale = 0.35;
      next.cameraShake = 1.0;
      next.calloutText = resolveChaserCrushedCallout(plan, rp.label, rp.isHero);
      next.calloutColor = '#ef4444';
      next.calloutTimer = 1.8;
      events.push({ type: 'racer_crushed', slotIndex: r.slotIndex, isHero: rp.isHero });
      continue;
    }

    if (r.z >= plan.finishZ) {
      finishedCount += 1;
      r.status = 'escaped';
      r.finishRank = finishedCount;
      events.push({ type: 'racer_escaped', slotIndex: r.slotIndex, rank: finishedCount });
    }
  }

  if (nearestRunningGap > 0 && nearestRunningGap < 15 && next.chaserCloseCooldown <= 0 && next.phase === 'running') {
    next.chaserCloseCooldown = 3.2;
    events.push({ type: 'chaser_close', gapMeters: Math.round(nearestRunningGap) });
    if (!next.calloutText) {
      next.calloutText = plan.lang === 'id' ? 'AWAS DI BELAKANG!' : 'WATCH BEHIND!';
      next.calloutColor = '#f97316';
      next.calloutTimer = 1.1;
    }
  }

  const stillRunning = next.racers.some((r) => r.status === 'running');
  if (!stillRunning && next.phase !== 'finale') {
    next.phase = 'finale';
    next.slowMoTimer = 0;
    next.timeScale = 1;
    const survivors = next.racers.filter((r) => r.status === 'escaped').length;
    next.calloutText =
      plan.lang === 'id'
        ? (survivors > 0 ? `${survivors} SELAMAT!` : 'SEMUA TERGILAS!')
        : (survivors > 0 ? `${survivors} ESCAPED!` : 'ALL CRUSHED!');
    next.calloutColor = survivors > 0 ? '#22c55e' : '#ef4444';
    next.calloutTimer = 9.0;
    events.push({ type: 'escape_finish', survivors });
  }

  return { state: next, events };
}
