import { DOMINO_COUNTDOWN_SEC } from './layout.ts';
import type {
  DominoEvent,
  DominoHudSnapshot,
  DominoPlan,
  DominoState,
} from './types.ts';

const MAX_FALL_RAD = 1.18;

export function createDominoState(plan: DominoPlan, round = 1): DominoState {
  return {
    phase: 'countdown',
    elapsedSec: 0,
    countdownLast: 0,
    timeScale: 1,
    cameraShake: 0,
    heroX: plan.startX,
    heroZ: plan.startZ,
    heroYawRad: plan.startYawRad,
    heroSpeed: 0,
    heroBraked: false,
    fallenCount: 0,
    activeWaveIdx: 0,
    slowMoLeftSec: 0,
    finaleFired: false,
    blocks: plan.blocks.map(() => ({
      angleRad: 0,
      angVel: 0,
      fallen: false,
      hitTriggered: false,
    })),
    debris: plan.finalePieces.map((p) => ({
      x: p.homeX,
      y: p.homeY,
      z: p.homeZ,
      vx: 0,
      vy: 0,
      vz: 0,
      rotX: 0,
      rotZ: 0,
    })),
    calloutText: null,
    calloutColor: '#facc15',
    calloutLeftSec: 0,
    round,
  };
}

export function stepDominoState(
  prev: DominoState,
  plan: DominoPlan,
  rawDt: number,
): { state: DominoState; events: DominoEvent[] } {
  const dtBase = Math.max(0.001, Math.min(0.05, rawDt));
  const events: DominoEvent[] = [];
  const s: DominoState = {
    ...prev,
    blocks: prev.blocks.map((b) => ({ ...b })),
    debris: prev.debris.map((d) => ({ ...d })),
  };

  if (s.slowMoLeftSec > 0) {
    s.slowMoLeftSec = Math.max(0, s.slowMoLeftSec - dtBase);
    s.timeScale = s.slowMoLeftSec > 0 ? 0.42 : 1;
  } else {
    s.timeScale = 1;
  }
  const dt = dtBase * s.timeScale;
  s.elapsedSec += dt;
  s.cameraShake = Math.max(0, s.cameraShake - dtBase * 2.4);
  if (s.calloutLeftSec > 0) {
    s.calloutLeftSec = Math.max(0, s.calloutLeftSec - dtBase);
    if (s.calloutLeftSec <= 0) s.calloutText = null;
  }

  const isId = plan.lang === 'id';

  if (s.phase === 'countdown') {
    const rem = DOMINO_COUNTDOWN_SEC - s.elapsedSec;
    const countVal: 0 | 1 | 2 | 3 = rem > 1.6 ? 3 : rem > 0.8 ? 2 : rem > 0 ? 1 : 0;
    if (countVal !== 0 && countVal !== s.countdownLast) {
      s.countdownLast = countVal;
      events.push({ type: 'countdown_tick', value: countVal });
    }
    if (s.elapsedSec >= DOMINO_COUNTDOWN_SEC) {
      s.phase = 'launch';
      s.elapsedSec = 0;
      s.countdownLast = 0;
      s.calloutText = isId ? 'GAS!' : 'GO!';
      s.calloutColor = '#22c55e';
      s.calloutLeftSec = 0.85;
      events.push({ type: 'hero_launch' });
    }
    return { state: s, events };
  }

  const dirX = Math.sin(plan.startYawRad);
  const dirZ = Math.cos(plan.startYawRad);

  if (s.phase === 'launch') {
    const t = Math.min(1, s.elapsedSec / plan.hitTimeSec);
    const eased = t * t;
    s.heroX = plan.startX + dirX * eased * 12.2;
    s.heroZ = plan.startZ + dirZ * eased * 12.2;
    s.heroSpeed = 14 + t * 18;
    if (t >= 1) {
      s.phase = 'cascading';
      s.elapsedSec = 0;
      s.heroBraked = true;
      s.cameraShake = 0.55;
      s.calloutText = isId ? 'BERANTAI!' : 'CHAIN!';
      s.calloutColor = '#38bdf8';
      s.calloutLeftSec = 1.1;
    }
    return { state: s, events };
  }

  // Gentle coast-stop for hero vehicle after triggering domino #0
  if (s.heroBraked && s.heroSpeed > 0.1) {
    s.heroSpeed = Math.max(0, s.heroSpeed - dt * 16);
    s.heroX += dirX * s.heroSpeed * dt * 0.16;
    s.heroZ += dirZ * s.heroSpeed * dt * 0.16;
  }

  let fallen = 0;
  let maxHitIdx = s.activeWaveIdx;
  for (let i = 0; i < plan.blocks.length; i++) {
    const spec = plan.blocks[i];
    const bs = s.blocks[i];
    if (!bs.hitTriggered && s.elapsedSec >= spec.triggerTimeSec) {
      bs.hitTriggered = true;
      bs.angVel = 3.6;
      maxHitIdx = Math.max(maxHitIdx, i);
      events.push({
        type: 'domino_hit',
        index: i,
        progress01: i / Math.max(1, plan.blocks.length - 1),
        x: spec.x,
        z: spec.z,
      });
    }
    if (bs.hitTriggered && bs.angleRad < MAX_FALL_RAD) {
      bs.angVel += 11.5 * dt;
      bs.angleRad = Math.min(MAX_FALL_RAD, bs.angleRad + bs.angVel * dt);
      if (bs.angleRad >= MAX_FALL_RAD * 0.85) bs.fallen = true;
    }
    if (bs.fallen || bs.angleRad >= MAX_FALL_RAD * 0.85) fallen += 1;
  }
  s.fallenCount = fallen;
  s.activeWaveIdx = maxHitIdx;

  if (s.phase === 'cascading' && s.elapsedSec >= plan.cascadeEndSec) {
    s.phase = 'finale_slowmo';
    s.elapsedSec = 0;
    s.finaleFired = true;
    s.slowMoLeftSec = 1.6;
    s.cameraShake = 1.15;
    s.calloutText = isId ? 'BOOM! SELESAI!' : 'BOOM! COMPLETE!';
    s.calloutColor = '#f97316';
    s.calloutLeftSec = 2.4;
    for (let i = 0; i < s.debris.length; i++) {
      const ang = (i / Math.max(1, s.debris.length)) * Math.PI * 2 + plan.seed * 0.01;
      const spd = 6.5 + (i % 3) * 2.8;
      s.debris[i].vx = Math.cos(ang) * spd;
      s.debris[i].vy = 7.5 + (i % 3) * 2.4;
      s.debris[i].vz = Math.sin(ang) * spd;
    }
    events.push({ type: 'finale_boom', x: plan.finaleCenterX, z: plan.finaleCenterZ });
  }

  if (s.finaleFired) {
    for (let i = 0; i < s.debris.length; i++) {
      const d = s.debris[i];
      d.vy -= 18 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      d.rotX += dt * (4.2 + (i % 3));
      d.rotZ += dt * (3.1 + (i % 2));
      if (d.y < 0.6) {
        d.y = 0.6;
        d.vy = Math.abs(d.vy) * 0.36;
        d.vx *= 0.82;
        d.vz *= 0.82;
      }
    }
  }

  if (s.phase === 'finale_slowmo' && s.elapsedSec >= 2.2) {
    s.phase = 'done';
    s.elapsedSec = 0;
  }

  return { state: s, events };
}

export function buildDominoHudSnapshot(plan: DominoPlan, state: DominoState): DominoHudSnapshot {
  const total = plan.blocks.length;
  return {
    phase: state.phase,
    lang: plan.lang,
    pattern: plan.pattern,
    heroLabel: plan.heroLabel,
    fallenCount: state.fallenCount,
    totalCount: total,
    progress01: Math.max(0, Math.min(1, state.fallenCount / Math.max(1, total))),
    countdownValue: state.phase === 'countdown' ? state.countdownLast : 0,
    calloutText: state.calloutText,
    calloutColor: state.calloutColor,
    slowMoActive: state.timeScale < 0.85,
    round: state.round,
  };
}
