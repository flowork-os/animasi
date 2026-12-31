import { SHOW_INTRO_GUESS_SEC } from '../showEngagement.ts';
import type {
  RescueTeamEvent,
  RescueTeamHudSnapshot,
  RescueTeamPlan,
  RescueTeamState,
} from './types.ts';

const COUNTDOWN_SEC = 3.0;
const END_CTA_HOLD_SEC = 3.2;

export function createRescueTeamState(plan: RescueTeamPlan): RescueTeamState {
  return {
    phase: 'intro_guess',
    elapsedSec: 0,
    phaseElapsedSec: 0,
    countdownValue: 0,
    cameraShake: 0,
    unitStates: plan.units.map((u) => ({
      z: plan.startZ,
      x: u.laneX,
      speed: 0,
      arrived: false,
      sirenOn: false,
    })),
    victimZ: plan.accidentZ,
    fireLevel: 1,
    washProgress: 0,
    actIndex: 1,
    calloutText: '',
    calloutColor: '#ef4444',
    arrivedOrder: [],
  };
}

export function stepRescueTeamState(
  prev: RescueTeamState,
  plan: RescueTeamPlan,
  rawDt: number,
): { state: RescueTeamState; events: RescueTeamEvent[] } {
  const dt = Math.max(0.001, Math.min(0.05, rawDt));
  const events: RescueTeamEvent[] = [];
  const s: RescueTeamState = {
    ...prev,
    unitStates: prev.unitStates.map((u) => ({ ...u })),
    arrivedOrder: [...prev.arrivedOrder],
  };

  s.elapsedSec += dt;
  s.phaseElapsedSec += dt;
  s.cameraShake = Math.max(0, s.cameraShake - dt * 1.6);
  const isId = plan.lang === 'id';

  if (s.phase === 'intro_guess') {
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
      s.phase = 'act1_alarm';
      s.phaseElapsedSec = 0;
      s.actIndex = 1;
      s.calloutText = isId ? 'DARURAT! TIM MELUNCUR!' : 'EMERGENCY! DISPATCH!';
      s.calloutColor = '#f97316';
      s.unitStates.forEach((us) => {
        us.sirenOn = true;
        us.speed = 4;
      });
      events.push({ type: 'alarm_dispatch' });
    }
    return { state: s, events };
  }

  if (s.phase === 'act1_alarm') {
    const stopZ = plan.accidentZ - 8.5;
    let allArrived = true;
    for (let i = 0; i < plan.units.length; i += 1) {
      const spec = plan.units[i];
      const us = s.unitStates[i];
      if (!us.arrived) {
        us.speed = Math.min(spec.cruiseSpeedMps, us.speed + dt * 12);
        us.z = Math.min(stopZ + (spec.role === 'police' ? 1.5 : 0), us.z + us.speed * dt);
        if (us.z >= stopZ - 0.1) {
          us.arrived = true;
          us.speed = 0;
          const isFirst = s.arrivedOrder.length === 0;
          s.arrivedOrder.push(i);
          if (isFirst) {
            s.calloutText = isId
              ? `${spec.labelId.toUpperCase()} TIBA PERTAMA!`
              : `${spec.labelEn.toUpperCase()} FIRST!`;
            s.calloutColor = spec.colorHex;
            s.cameraShake = 0.55;
          }
          events.push({ type: 'unit_arrived', unit: spec, isFirst });
        } else {
          allArrived = false;
        }
      }
    }

    if (allArrived) {
      s.phase = 'act2_rescue';
      s.phaseElapsedSec = 0;
      s.actIndex = 2;
      s.calloutText = isId ? 'PADAMKAN API!' : 'PUT OUT THE FIRE!';
      s.calloutColor = '#38bdf8';
      events.push({ type: 'fire_spray_start' });
    }
    return { state: s, events };
  }

  if (s.phase === 'act2_rescue') {
    // Fire truck sprays water jet until fireLevel hits 0
    if (s.fireLevel > 0) {
      s.fireLevel = Math.max(0, s.fireLevel - dt * 0.34);
      if (s.fireLevel === 0) {
        s.calloutText = isId ? 'API PADAM! LANJUT CUCI BUSA!' : 'FIRE OUT! TO FOAM WASH!';
        s.calloutColor = '#34d399';
        events.push({ type: 'fire_extinguished' });
      }
    }
    if (s.fireLevel === 0 && s.phaseElapsedSec >= 3.8) {
      s.phase = 'act3_wash';
      s.phaseElapsedSec = 0;
      s.actIndex = 3;
      s.calloutText = isId ? 'BABAK 3 · CUCI BUSA!' : 'ACT 3 · FOAM WASH!';
      s.calloutColor = '#22d3ee';
      events.push({ type: 'wash_start' });
    }
    return { state: s, events };
  }

  if (s.phase === 'act3_wash') {
    // Escort rescued car smoothly through the foam_car_wash arch
    s.victimZ = Math.min(plan.finishZ, s.victimZ + dt * 9.5);
    const escortTarget = s.victimZ - 8.2;
    s.unitStates.forEach((us) => {
      if (us.z < escortTarget) us.z = Math.min(escortTarget, us.z + dt * 9.5);
    });

    if (s.victimZ >= plan.washZ - 5.5) {
      s.washProgress = Math.min(1, s.washProgress + dt * 0.55);
    }
    if (s.victimZ >= plan.finishZ - 0.1 || s.phaseElapsedSec >= 5.2) {
      s.washProgress = 1;
      s.unitStates.forEach((us) => {
        us.sirenOn = false;
      });
      events.push({ type: 'wash_complete' });
      const winnerIdx = s.arrivedOrder[0] ?? plan.fastestIndex;
      const winner = plan.units[winnerIdx] ?? plan.units[0];
      s.phase = 'finale';
      s.phaseElapsedSec = 0;
      s.calloutText = isId ? 'MOBIL BERSIH BERKILAU!' : 'SPARKLING CLEAN!';
      s.calloutColor = '#34d399';
      events.push({ type: 'finale_start', winner });
    }
    return { state: s, events };
  }

  if (s.phase === 'finale') {
    if (s.phaseElapsedSec >= END_CTA_HOLD_SEC) {
      s.phase = 'done';
      s.phaseElapsedSec = 0;
    }
    return { state: s, events };
  }

  return { state: s, events };
}

export function buildRescueTeamHudSnapshot(
  plan: RescueTeamPlan,
  state: RescueTeamState,
): RescueTeamHudSnapshot {
  const isId = plan.lang === 'id';
  const actLabel =
    state.actIndex === 1
      ? (isId ? 'BABAK 1 · DARURAT' : 'ACT 1 · ALARM')
      : state.actIndex === 2
        ? (isId ? 'BABAK 2 · PADAMKAN' : 'ACT 2 · RESCUE')
        : (isId ? 'BABAK 3 · CUCI BUSA' : 'ACT 3 · FOAM WASH');
  const firstIdx = state.arrivedOrder[0] ?? -1;

  return {
    phase: state.phase,
    actIndex: state.actIndex,
    actLabel,
    lang: plan.lang,
    victimLabel: isId ? plan.victimLabelId : plan.victimLabelEn,
    countdownValue: state.countdownValue,
    firePct: Math.round(state.fireLevel * 100),
    washPct: Math.round(state.washProgress * 100),
    calloutText: state.calloutText,
    calloutColor: state.calloutColor,
    units: plan.units.map((u, idx) => ({
      index: idx,
      label: isId ? u.labelId : u.labelEn,
      colorHex: u.colorHex,
      role: u.role,
      arrived: state.unitStates[idx]?.arrived ?? false,
      isFirst: idx === firstIdx,
    })),
    guessPrompt: state.phase === 'intro_guess' ? plan.guessPrompt : null,
    endCta: state.phase === 'finale' || state.phase === 'done' ? plan.endCta : null,
  };
}
