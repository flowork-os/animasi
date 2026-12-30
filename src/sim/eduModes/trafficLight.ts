/**
 * Pure simulation engine for `edu_traffic_light` ("Lampu Merah, Lampu Hijau").
 * Zero three/DOM/React imports.
 */

export type TrafficSignal = 'green' | 'yellow' | 'red';

export interface TrafficLightConfig {
  greenSec: number;
  yellowSec: number;
  redSec: number;
  trackLengthM: number;
  maxSpeedMps: number;
}

export interface TrafficLightState {
  elapsedSec: number;
  signal: TrafficSignal;
  signalElapsedSec: number;
  positionM: number;
  speedMps: number;
  completed: boolean;
  violations: number;
  cycleCount: number;
}

export const DEFAULT_TRAFFIC_LIGHT_CONFIG: TrafficLightConfig = {
  greenSec: 4.5,
  yellowSec: 1.5,
  redSec: 3.0,
  trackLengthM: 120,
  maxSpeedMps: 14,
};

export function createTrafficLightState(): TrafficLightState {
  return {
    elapsedSec: 0,
    signal: 'green',
    signalElapsedSec: 0,
    positionM: 0,
    speedMps: 0,
    completed: false,
    violations: 0,
    cycleCount: 0,
  };
}

export function getTrafficSignalLabel(signal: TrafficSignal, lang: 'id' | 'en' = 'id'): string {
  if (lang === 'en') {
    if (signal === 'green') return 'GREEN — GO!';
    if (signal === 'yellow') return 'YELLOW — SLOW DOWN!';
    return 'RED — STOP!';
  }
  if (signal === 'green') return 'HIJAU — JALAN!';
  if (signal === 'yellow') return 'KUNING — PELAN!';
  return 'MERAH — BERHENTI!';
}

export function getSignalAtTime(
  elapsedSec: number,
  cfg: TrafficLightConfig = DEFAULT_TRAFFIC_LIGHT_CONFIG,
): { signal: TrafficSignal; cycleCount: number; phaseSec: number } {
  const safeT = Math.max(0, elapsedSec);
  const period = Math.max(1, cfg.greenSec + cfg.yellowSec + cfg.redSec);
  const cycleCount = Math.floor(safeT / period);
  const phaseSec = safeT % period;
  if (phaseSec < cfg.greenSec) return { signal: 'green', cycleCount, phaseSec };
  if (phaseSec < cfg.greenSec + cfg.yellowSec) {
    return { signal: 'yellow', cycleCount, phaseSec: phaseSec - cfg.greenSec };
  }
  return { signal: 'red', cycleCount, phaseSec: phaseSec - cfg.greenSec - cfg.yellowSec };
}

export function stepTrafficLightState(
  prev: TrafficLightState,
  dt: number,
  throttle = 1,
  cfg: TrafficLightConfig = DEFAULT_TRAFFIC_LIGHT_CONFIG,
): TrafficLightState {
  const safeDt = Math.max(0, Math.min(0.25, dt));
  const elapsedSec = prev.elapsedSec + safeDt;
  const { signal, cycleCount, phaseSec } = getSignalAtTime(elapsedSec, cfg);
  const safeThrottle = Math.max(0, Math.min(1, throttle));

  let targetSpeed = 0;
  if (signal === 'green') targetSpeed = cfg.maxSpeedMps * safeThrottle;
  else if (signal === 'yellow') targetSpeed = cfg.maxSpeedMps * 0.35 * safeThrottle;
  else targetSpeed = 0;

  const accel = targetSpeed > prev.speedMps ? 10 : 18;
  const nextSpeed =
    prev.speedMps < targetSpeed
      ? Math.min(targetSpeed, prev.speedMps + accel * safeDt)
      : Math.max(targetSpeed, prev.speedMps - accel * safeDt);

  const violations =
    prev.violations + (signal === 'red' && prev.signal !== 'red' && prev.speedMps > cfg.maxSpeedMps * 0.65 ? 1 : 0);

  const positionM = prev.completed
    ? cfg.trackLengthM
    : Math.min(cfg.trackLengthM, prev.positionM + nextSpeed * safeDt);
  const completed = prev.completed || positionM >= cfg.trackLengthM;

  return {
    elapsedSec,
    signal,
    signalElapsedSec: phaseSec,
    positionM,
    speedMps: completed ? 0 : nextSpeed,
    completed,
    violations,
    cycleCount,
  };
}
