import { SHOW_INTRO_GUESS_SEC } from '../showEngagement.ts';
import type {
  SqueezeGateEvent,
  SqueezeGateHudSnapshot,
  SqueezeGatePlan,
  SqueezeGateState,
} from './types.ts';

const COUNTDOWN_SEC = 3.0;
const PASS_HOLD_SEC = 1.45;
const BONK_SLOWMO_SEC = 1.65;
const FINALE_HOLD_SEC = 3.4;

export function createSqueezeGateState(plan: SqueezeGatePlan, round = 1): SqueezeGateState {
  return {
    phase: 'intro_guess',
    elapsedSec: 0,
    phaseElapsedSec: 0,
    countdownLast: 0,
    timeScale: 1,
    cameraShake: 0,
    activeIndex: 0,
    vehicleX: 0,
    vehicleY: 0,
    vehicleZ: plan.startZ,
    vehicleSpeed: 0,
    vehiclePitchRad: 0,
    vehicleRollRad: 0,
    vehicleYawOffsetRad: 0,
    gateImpactFlash: 0,
    swingAngleRad: 0,
    results: plan.contenders.map(() => 'pending'),
    passCount: 0,
    failCount: 0,
    calloutText: null,
    calloutColor: '#facc15',
    calloutLeftSec: 0,
    round,
  };
}

function advanceContender(
  s: SqueezeGateState,
  plan: SqueezeGatePlan,
  events: SqueezeGateEvent[],
): void {
  const nextIdx = s.activeIndex + 1;
  if (nextIdx >= plan.contenders.length) {
    s.phase = 'finale';
    s.phaseElapsedSec = 0;
    s.timeScale = 1;
    s.vehicleSpeed = 0;
    events.push({
      type: 'finale_start',
      passCount: s.passCount,
      totalCount: plan.contenders.length,
    });
    s.calloutText =
      plan.lang === 'id'
        ? `${s.passCount}/${plan.contenders.length} LOLOS!`
        : `${s.passCount}/${plan.contenders.length} PASSED!`;
    s.calloutColor = '#22c55e';
    s.calloutLeftSec = FINALE_HOLD_SEC;
    return;
  }
  s.activeIndex = nextIdx;
  s.phase = 'approach';
  s.phaseElapsedSec = 0;
  s.timeScale = 1;
  s.vehicleX = 0;
  s.vehicleY = 0;
  s.vehicleZ = plan.startZ;
  s.vehicleSpeed = 0;
  s.vehiclePitchRad = 0;
  s.vehicleRollRad = 0;
  s.vehicleYawOffsetRad = 0;
  s.swingAngleRad = 0;
  events.push({
    type: 'contender_launch',
    index: nextIdx,
    assetId: plan.contenders[nextIdx].assetId,
  });
}

export function stepSqueezeGateState(
  prev: SqueezeGateState,
  plan: SqueezeGatePlan,
  rawDt: number,
): { state: SqueezeGateState; events: SqueezeGateEvent[] } {
  const dt = Math.max(0.001, Math.min(0.05, rawDt));
  const s: SqueezeGateState = {
    ...prev,
    results: [...prev.results],
  };
  const events: SqueezeGateEvent[] = [];

  s.elapsedSec += dt;
  s.cameraShake = Math.max(0, s.cameraShake - dt * 2.2);
  s.gateImpactFlash = Math.max(0, s.gateImpactFlash - dt * 2.8);
  if (s.calloutLeftSec > 0) {
    s.calloutLeftSec = Math.max(0, s.calloutLeftSec - dt);
    if (s.calloutLeftSec === 0) s.calloutText = null;
  }

  const active = plan.contenders[s.activeIndex] ?? plan.contenders[0];

  if (s.phase === 'intro_guess') {
    s.phaseElapsedSec += dt;
    if (s.phaseElapsedSec >= SHOW_INTRO_GUESS_SEC) {
      s.phase = 'countdown';
      s.phaseElapsedSec = 0;
      s.countdownLast = 3;
      events.push({ type: 'countdown_tick', value: 3 });
    }
    return { state: s, events };
  }

  if (s.phase === 'countdown') {
    s.phaseElapsedSec += dt;
    const rem = Math.max(0, COUNTDOWN_SEC - s.phaseElapsedSec);
    const val = (rem > 2 ? 3 : rem > 1 ? 2 : rem > 0 ? 1 : 0) as 0 | 1 | 2 | 3;
    if (val > 0 && val !== s.countdownLast) {
      s.countdownLast = val;
      events.push({ type: 'countdown_tick', value: val as 1 | 2 | 3 });
    }
    if (s.phaseElapsedSec >= COUNTDOWN_SEC) {
      s.phase = 'approach';
      s.phaseElapsedSec = 0;
      s.countdownLast = 0;
      s.calloutText = plan.lang === 'id' ? 'GAS!' : 'GO!';
      s.calloutColor = '#22c55e';
      s.calloutLeftSec = 0.7;
      events.push({ type: 'contender_launch', index: s.activeIndex, assetId: active.assetId });
    }
    return { state: s, events };
  }

  if (s.phase === 'approach') {
    s.phaseElapsedSec += dt;
    const accel = 22;
    s.vehicleSpeed = Math.min(active.topSpeed, s.vehicleSpeed + accel * dt);
    s.vehicleZ += s.vehicleSpeed * dt;

    const triggerZ = plan.gateZ - Math.max(1.2, active.lengthM * 0.42);
    if (s.vehicleZ >= triggerZ) {
      if (active.expectedPass) {
        s.phase = 'pass';
        s.phaseElapsedSec = 0;
        s.results[s.activeIndex] = 'pass';
        s.passCount += 1;
        s.swingAngleRad = 0.55;
        s.calloutText = plan.lang === 'id' ? 'LOLOS!' : 'FITS!';
        s.calloutColor = '#22c55e';
        s.calloutLeftSec = PASS_HOLD_SEC;
        events.push({
          type: 'gate_pass',
          index: s.activeIndex,
          assetId: active.assetId,
          z: plan.gateZ,
        });
      } else {
        const reason = active.failReason === 'too_tall' ? 'too_tall' : 'too_wide';
        s.phase = 'bonk_slowmo';
        s.phaseElapsedSec = 0;
        s.timeScale = 0.36;
        s.cameraShake = 1.0;
        s.gateImpactFlash = 1.0;
        s.results[s.activeIndex] = 'fail';
        s.failCount += 1;
        s.vehicleSpeed = -9.5;
        s.calloutText =
          plan.lang === 'id'
            ? reason === 'too_tall'
              ? 'MENTOK ATAP!'
              : 'NYANGKUT!'
            : reason === 'too_tall'
              ? 'TOO TALL!'
              : 'TOO WIDE!';
        s.calloutColor = '#ef4444';
        s.calloutLeftSec = BONK_SLOWMO_SEC;
        events.push({
          type: 'gate_bonk',
          index: s.activeIndex,
          assetId: active.assetId,
          reason,
          z: plan.gateZ,
        });
      }
    }
    return { state: s, events };
  }

  if (s.phase === 'pass') {
    s.phaseElapsedSec += dt;
    s.vehicleSpeed = Math.min(active.topSpeed * 1.18, s.vehicleSpeed + 12 * dt);
    s.vehicleZ += s.vehicleSpeed * dt;
    s.swingAngleRad = Math.max(0, s.swingAngleRad - dt * 0.48);
    if (s.phaseElapsedSec >= PASS_HOLD_SEC) {
      advanceContender(s, plan, events);
    }
    return { state: s, events };
  }

  if (s.phase === 'bonk_slowmo') {
    s.phaseElapsedSec += dt;
    const simDt = dt * s.timeScale;
    s.timeScale = Math.min(1, 0.36 + s.phaseElapsedSec * 0.34);
    const t = s.phaseElapsedSec;
    s.vehicleZ += s.vehicleSpeed * simDt;
    s.vehicleSpeed *= 1 - Math.min(0.9, simDt * 1.8);
    s.vehicleY = Math.max(0, Math.sin(Math.min(Math.PI, t * 2.5)) * 1.85);
    s.vehiclePitchRad = active.failReason === 'too_tall' ? -0.46 * Math.min(1, t * 1.9) : 0.24 * Math.sin(t * 5);
    s.vehicleRollRad = active.failReason === 'too_wide' ? 0.52 * Math.sin(t * 3.1) : 0.16 * Math.sin(t * 4);
    s.vehicleYawOffsetRad = 0.42 * Math.min(1, t * 1.4) * (s.activeIndex % 2 === 0 ? 1 : -1);
    if (s.phaseElapsedSec >= BONK_SLOWMO_SEC) {
      advanceContender(s, plan, events);
    }
    return { state: s, events };
  }

  if (s.phase === 'finale') {
    s.phaseElapsedSec += dt;
    if (s.phaseElapsedSec >= FINALE_HOLD_SEC) {
      s.phase = 'done';
      s.phaseElapsedSec = 0;
    }
    return { state: s, events };
  }

  return { state: s, events };
}

export function buildSqueezeGateHudSnapshot(
  plan: SqueezeGatePlan,
  state: SqueezeGateState,
): SqueezeGateHudSnapshot {
  const active = plan.contenders[state.activeIndex] ?? plan.contenders[0];
  return {
    phase: state.phase,
    lang: plan.lang,
    style: plan.style,
    activeIndex: state.activeIndex,
    totalCount: plan.contenders.length,
    activeLabel: active.label,
    activeWidthM: active.widthM,
    activeHeightM: active.heightM,
    gapWidthM: plan.gapWidthM,
    gapHeightM: plan.gapHeightM,
    passCount: state.passCount,
    failCount: state.failCount,
    countdownValue: state.phase === 'countdown' ? state.countdownLast : 0,
    slowMoActive: state.phase === 'bonk_slowmo',
    calloutText: state.calloutText,
    calloutColor: state.calloutColor,
    checklist: plan.contenders.map((c, idx) => ({
      index: idx,
      label: c.label,
      colorHex: c.colorHex,
      result: state.results[idx] ?? 'pending',
      active: idx === state.activeIndex && state.phase !== 'finale' && state.phase !== 'done',
      failReason: c.failReason,
    })),
    guessPrompt: state.phase === 'intro_guess' ? plan.guessPrompt : null,
    endCta: state.phase === 'finale' || state.phase === 'done' ? plan.endCta : null,
    round: state.round,
  };
}
