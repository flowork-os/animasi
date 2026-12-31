import { SHOW_INTRO_GUESS_SEC } from '../showEngagement.ts';
import type {
  FragileBridgeEvent,
  FragileBridgeHudSnapshot,
  FragileBridgePlan,
  FragileBridgeState,
} from './types.ts';

const GRAVITY = 18.0;
const COUNTDOWN_SEC = 3.0;
const END_CTA_HOLD_SEC = 3.2;

export function createFragileBridgeState(plan: FragileBridgePlan): FragileBridgeState {
  return {
    phase: 'intro_guess',
    elapsedSec: 0,
    phaseElapsedSec: 0,
    activeIndex: 0,
    vehicleZ: plan.startZ,
    vehicleY: 0,
    vehiclePitch: 0,
    vehicleRoll: 0,
    vehicleSpeed: 0,
    timeScale: 1,
    cameraShake: 0,
    countdownValue: 0,
    plankStates: plan.planks.map((p) => ({
      hp: p.initialHp,
      cracked: false,
      fallen: false,
      dropY: 0,
      dropVel: 0,
      tiltX: 0,
      tiltZ: 0,
      shake: 0,
    })),
    results: plan.contenders.map(() => 'pending'),
    calloutText: '',
    calloutColor: '#38bdf8',
    calloutTimer: 0,
    washedClean: false,
  };
}

export function stepFragileBridgeState(
  prev: FragileBridgeState,
  plan: FragileBridgePlan,
  rawDt: number,
): { state: FragileBridgeState; events: FragileBridgeEvent[] } {
  const dt = Math.max(0.001, Math.min(0.05, rawDt));
  const events: FragileBridgeEvent[] = [];
  const s: FragileBridgeState = {
    ...prev,
    plankStates: prev.plankStates.map((p) => ({ ...p })),
    results: [...prev.results],
  };

  const simDt = dt * s.timeScale;
  s.elapsedSec += dt;
  s.phaseElapsedSec += dt;
  s.cameraShake = Math.max(0, s.cameraShake - dt * 1.8);
  if (s.calloutTimer > 0) {
    s.calloutTimer = Math.max(0, s.calloutTimer - dt);
    if (s.calloutTimer === 0) s.calloutText = '';
  }

  // Update falling planks physics continuously
  for (const ps of s.plankStates) {
    if (ps.shake > 0) ps.shake = Math.max(0, ps.shake - dt * 2.5);
    if (ps.fallen && ps.dropY > -plan.pitDepthM - 0.8) {
      ps.dropVel += GRAVITY * simDt;
      ps.dropY = Math.max(-plan.pitDepthM - 0.8, ps.dropY - ps.dropVel * simDt);
      ps.tiltX += simDt * 1.4;
      ps.tiltZ += simDt * 0.65;
    }
  }

  const isId = plan.lang === 'id';
  const active = plan.contenders[s.activeIndex] ?? plan.contenders[0];

  if (s.phase === 'intro_guess') {
    s.vehicleZ = plan.startZ;
    s.vehicleY = 0;
    if (s.phaseElapsedSec >= SHOW_INTRO_GUESS_SEC) {
      s.phase = 'countdown';
      s.phaseElapsedSec = 0;
      s.countdownValue = 3;
      events.push({ type: 'countdown_tick', value: 3 });
    }
    return { state: s, events };
  }

  if (s.phase === 'countdown') {
    const left = Math.max(1, Math.min(3, Math.ceil(COUNTDOWN_SEC - s.phaseElapsedSec))) as 1 | 2 | 3;
    if (left !== s.countdownValue && left < s.countdownValue) {
      s.countdownValue = left;
      events.push({ type: 'countdown_tick', value: left });
    }
    if (s.phaseElapsedSec >= COUNTDOWN_SEC) {
      s.countdownValue = 0;
      s.phase = 'approach';
      s.phaseElapsedSec = 0;
      s.vehicleSpeed = 6;
      events.push({ type: 'run_start', contender: active });
    }
    return { state: s, events };
  }

  if (s.phase === 'approach') {
    s.timeScale = 1;
    s.vehicleSpeed = Math.min(active.speedMps, s.vehicleSpeed + simDt * 14);
    s.vehicleZ += s.vehicleSpeed * simDt;
    if (s.vehicleZ >= plan.bridgeStartZ) {
      s.phase = 'crossing';
      s.phaseElapsedSec = 0;
    }
    return { state: s, events };
  }

  if (s.phase === 'crossing') {
    s.timeScale = 1;
    s.vehicleZ += active.speedMps * simDt;
    s.vehicleSpeed = active.speedMps;

    // Check which plank the vehicle is currently crossing
    for (let i = 0; i < plan.planks.length; i += 1) {
      const p = plan.planks[i];
      const ps = s.plankStates[i];
      if (s.vehicleZ >= p.zStart + 0.5 && s.vehicleZ <= p.zEnd) {
        if (!ps.cracked && !ps.fallen) {
          ps.cracked = true;
          ps.shake = 1.0;
          s.cameraShake = Math.max(s.cameraShake, 0.35);
          events.push({ type: 'plank_crack', plankIndex: i });
        }
        // Subtle bridge bounce/wobble as car rolls over cracked wood
        s.vehicleY = -0.18 * Math.sin(((s.vehicleZ - p.zStart) / (p.zEnd - p.zStart)) * Math.PI);
        s.vehicleRoll = Math.sin(s.elapsedSec * 16 + i) * 0.04;

        if (!active.survives && i === active.breakPlankIndex && s.vehicleZ >= p.zCenter - 0.3 && !ps.fallen) {
          ps.fallen = true;
          ps.dropVel = 2.0;
          s.phase = 'splash_slowmo';
          s.phaseElapsedSec = 0;
          s.timeScale = 0.36;
          s.cameraShake = 1.0;
          s.results[s.activeIndex] = 'splash';
          s.calloutText = isId
            ? (plan.surfaceKind === 'lava' ? 'NYEBUR LAVA!' : plan.surfaceKind === 'mud' ? 'NYEBUR LUMPUR!' : 'BYUUUR!')
            : 'SPLASH!';
          s.calloutColor = '#fb7185';
          s.calloutTimer = 2.2;
          events.push({ type: 'plank_break', plankIndex: i, contender: active });
          events.push({ type: 'splash_fall', contender: active });
          return { state: s, events };
        }
      }
      // For surviving cars, planks dramatically crumble slightly AFTER the car passes them!
      if (active.survives && s.vehicleZ > p.zEnd + 2.2 && !ps.fallen && i > 0 && i < plan.planks.length - 1 && i % 2 === 1) {
        ps.fallen = true;
        ps.dropVel = 1.5;
        events.push({ type: 'plank_break', plankIndex: i, contender: active });
      }
    }

    if (s.vehicleZ >= plan.bridgeEndZ) {
      s.phase = 'wash_finish';
      s.phaseElapsedSec = 0;
      s.vehicleY = 0;
      s.vehicleRoll = 0;
      s.results[s.activeIndex] = 'pass';
      s.calloutText = isId ? 'LOLOS! CUCI BUSA!' : 'SAFE! FOAM WASH!';
      s.calloutColor = '#34d399';
      s.calloutTimer = 2.2;
      events.push({ type: 'wash_enter', contender: active });
    }
    return { state: s, events };
  }

  if (s.phase === 'splash_slowmo') {
    const fallDrop = Math.min(plan.pitDepthM + 0.5, s.phaseElapsedSec * 3.4);
    s.vehicleY = -fallDrop;
    s.vehiclePitch = Math.min(0.65, s.phaseElapsedSec * 0.55);
    s.vehicleRoll = Math.sin(s.elapsedSec * 9) * 0.25;
    s.vehicleZ += active.speedMps * 0.16 * simDt;
    if (s.phaseElapsedSec >= 2.1) {
      s.timeScale = 1;
      s.phase = 'next_ready';
      s.phaseElapsedSec = 0;
    }
    return { state: s, events };
  }

  if (s.phase === 'wash_finish') {
    s.timeScale = 1;
    s.vehicleZ += active.speedMps * 0.65 * simDt;
    s.vehicleRoll = Math.sin(s.elapsedSec * 14) * 0.05;
    if (s.vehicleZ >= plan.washZ) {
      s.washedClean = true;
    }
    if (s.vehicleZ >= plan.finishZ || s.phaseElapsedSec >= 2.8) {
      events.push({ type: 'contender_pass', contender: active });
      s.phase = 'next_ready';
      s.phaseElapsedSec = 0;
    }
    return { state: s, events };
  }

  if (s.phase === 'next_ready') {
    s.timeScale = 1;
    if (s.phaseElapsedSec >= 0.65) {
      if (s.activeIndex + 1 < plan.contenders.length) {
        s.activeIndex += 1;
        s.vehicleZ = plan.startZ;
        s.vehicleY = 0;
        s.vehiclePitch = 0;
        s.vehicleRoll = 0;
        s.vehicleSpeed = 6;
        s.washedClean = false;
        // Restore broken planks slightly weaker for dramatic next crossing!
        s.plankStates = plan.planks.map((p, i) => ({
          hp: Math.max(1, p.initialHp - s.activeIndex),
          cracked: s.plankStates[i].cracked || s.plankStates[i].fallen,
          fallen: false,
          dropY: 0,
          dropVel: 0,
          tiltX: 0,
          tiltZ: 0,
          shake: 0,
        }));
        s.phase = 'approach';
        s.phaseElapsedSec = 0;
        events.push({ type: 'run_start', contender: plan.contenders[s.activeIndex] });
      } else {
        const surviveCount = s.results.filter((r) => r === 'pass').length;
        const splashCount = s.results.filter((r) => r === 'splash').length;
        s.phase = 'finale';
        s.phaseElapsedSec = 0;
        events.push({ type: 'finale_start', surviveCount, splashCount });
      }
    }
    return { state: s, events };
  }

  if (s.phase === 'finale') {
    s.timeScale = 1;
    if (s.phaseElapsedSec >= END_CTA_HOLD_SEC) {
      s.phase = 'done';
      s.phaseElapsedSec = 0;
    }
    return { state: s, events };
  }

  return { state: s, events };
}

export function buildFragileBridgeHudSnapshot(
  plan: FragileBridgePlan,
  state: FragileBridgeState,
): FragileBridgeHudSnapshot {
  const isId = plan.lang === 'id';
  const active = plan.contenders[state.activeIndex] ?? plan.contenders[0];
  return {
    phase: state.phase,
    lang: plan.lang,
    surfaceKind: plan.surfaceKind,
    activeLabel: isId ? active.labelId : active.labelEn,
    activeWeightKg: active.weightKg,
    countdownValue: state.countdownValue,
    slowMoActive: state.phase === 'splash_slowmo',
    calloutText: state.calloutText,
    calloutColor: state.calloutColor,
    passCount: state.results.filter((r) => r === 'pass').length,
    splashCount: state.results.filter((r) => r === 'splash').length,
    intactPlanks: state.plankStates.filter((p) => !p.fallen).length,
    totalPlanks: state.plankStates.length,
    checklist: plan.contenders.map((c, idx) => ({
      index: idx,
      label: isId ? c.labelId : c.labelEn,
      colorHex: c.colorHex,
      result: state.results[idx] ?? 'pending',
      active: idx === state.activeIndex && state.phase !== 'finale' && state.phase !== 'done',
    })),
    guessPrompt: state.phase === 'intro_guess' ? plan.guessPrompt : null,
    endCta: state.phase === 'finale' || state.phase === 'done' ? plan.endCta : null,
  };
}
