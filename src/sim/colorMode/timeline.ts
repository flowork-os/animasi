import type { EpisodeLang } from '../eduAutoDirector.ts';
import { colorHeadingForward, type ColorEpisodePlan, type PaintColorItem, type Vec2XZ } from './catalog.ts';

export type ColorStagePhase = 'APPROACH' | 'SPRAY' | 'SHOWCASE' | 'EXIT' | 'DONE';

export const COLOR_PHASE_DURATIONS: Record<Exclude<ColorStagePhase, 'DONE'>, number> = {
  APPROACH: 4.8,
  SPRAY: 2.8,
  SHOWCASE: 3.2,
  EXIT: 1.5,
};

export interface ColorMachineState {
  stationIndex: number;
  stationCount: number;
  phase: ColorStagePhase;
  phaseElapsed: number;
  episodeElapsed: number;
  paused: boolean;
}

export type ColorMachineEvent =
  | { type: 'station_enter'; stationIndex: number }
  | { type: 'spray_start'; stationIndex: number }
  | { type: 'showcase_enter'; stationIndex: number }
  | { type: 'episode_done' };

export interface ColorStagePose {
  x: number;
  z: number;
  rotY: number;
  speedNorm: number;
  paintBlend: number;
  spraying: boolean;
  showcase: boolean;
  fromHex: string;
  toHex: string;
  activeColor: PaintColorItem;
  activeStationIndex: number;
}

export interface ColorModeHudSnapshot {
  active: boolean;
  phase: ColorStagePhase;
  lang: EpisodeLang;
  stationIndex: number;
  stationCount: number;
  colorId: string;
  colorLabel: string;
  colorHex: string;
  colorGlowHex: string;
  targetColorLabel?: string;
  targetColorHex?: string;
  targetColorGlowHex?: string;
  vehicleLabel: string;
  vehicleEmoji: string;
  paintBlend: number;
  progress: number;
  spraying: boolean;
  showcase: boolean;
}

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function smooth01(t: number): number {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

/** Smooth cubic Hermite interpolation between two oriented points across the map. */
export function sampleHermiteSegment(
  p0: Vec2XZ,
  h0: number,
  p1: Vec2XZ,
  h1: number,
  u: number,
): { x: number; z: number; rotY: number } {
  const t = clamp01(u);
  const t2 = t * t;
  const t3 = t2 * t;
  const f0 = colorHeadingForward(h0);
  const f1 = colorHeadingForward(h1);
  const dist = Math.hypot(p1.x - p0.x, p1.z - p0.z);
  const m = Math.max(8, dist * 0.92);
  const m0x = f0.x * m;
  const m0z = f0.z * m;
  const m1x = f1.x * m;
  const m1z = f1.z * m;

  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = t3 - 2 * t2 + t;
  const h01 = -2 * t3 + 3 * t2;
  const h11 = t3 - t2;

  const x = h00 * p0.x + h10 * m0x + h01 * p1.x + h11 * m1x;
  const z = h00 * p0.z + h10 * m0z + h01 * p1.z + h11 * m1z;

  const dh00 = 6 * t2 - 6 * t;
  const dh10 = 3 * t2 - 4 * t + 1;
  const dh01 = -6 * t2 + 6 * t;
  const dh11 = 3 * t2 - 2 * t;
  const tx = dh00 * p0.x + dh10 * m0x + dh01 * p1.x + dh11 * m1x;
  const tz = dh00 * p0.z + dh10 * m0z + dh01 * p1.z + dh11 * m1z;
  const rotY = Math.hypot(tx, tz) > 1e-4 ? Math.atan2(-tx, -tz) : h1;
  return { x, z, rotY };
}

export function createColorMachine(stationCount: number): ColorMachineState {
  return {
    stationIndex: 0,
    stationCount: Math.max(1, stationCount),
    phase: 'APPROACH',
    phaseElapsed: 0,
    episodeElapsed: 0,
    paused: false,
  };
}

export function startColorMachine(state: ColorMachineState): {
  state: ColorMachineState;
  events: ColorMachineEvent[];
} {
  return {
    state: { ...state, stationIndex: 0, phase: 'APPROACH', phaseElapsed: 0, episodeElapsed: 0 },
    events: [{ type: 'station_enter', stationIndex: 0 }],
  };
}

export function stepColorMachine(
  state: ColorMachineState,
  dt: number,
): { state: ColorMachineState; events: ColorMachineEvent[] } {
  if (state.paused || state.phase === 'DONE' || dt <= 0) {
    return { state, events: [] };
  }
  const next: ColorMachineState = {
    ...state,
    phaseElapsed: state.phaseElapsed + dt,
    episodeElapsed: state.episodeElapsed + dt,
  };
  const events: ColorMachineEvent[] = [];

  const dur = COLOR_PHASE_DURATIONS[next.phase];
  if (next.phaseElapsed >= dur) {
    next.phaseElapsed -= dur;
    if (next.phase === 'APPROACH') {
      next.phase = 'SPRAY';
      events.push({ type: 'spray_start', stationIndex: next.stationIndex });
    } else if (next.phase === 'SPRAY') {
      next.phase = 'SHOWCASE';
      events.push({ type: 'showcase_enter', stationIndex: next.stationIndex });
    } else if (next.phase === 'SHOWCASE') {
      next.phase = 'EXIT';
    } else if (next.phase === 'EXIT') {
      if (next.stationIndex + 1 < next.stationCount) {
        next.stationIndex += 1;
        next.phase = 'APPROACH';
        next.phaseElapsed = 0;
        events.push({ type: 'station_enter', stationIndex: next.stationIndex });
      } else {
        next.phase = 'DONE';
        next.phaseElapsed = 0;
        events.push({ type: 'episode_done' });
      }
    }
  }
  return { state: next, events };
}

export function getColorPhaseProgress(state: ColorMachineState): number {
  if (state.phase === 'DONE') return 1;
  return clamp01(state.phaseElapsed / COLOR_PHASE_DURATIONS[state.phase]);
}

export function getColorEpisodeProgress(state: ColorMachineState): number {
  const perStation =
    COLOR_PHASE_DURATIONS.APPROACH +
    COLOR_PHASE_DURATIONS.SPRAY +
    COLOR_PHASE_DURATIONS.SHOWCASE +
    COLOR_PHASE_DURATIONS.EXIT;
  const total = Math.max(1, state.stationCount * perStation);
  return clamp01(state.episodeElapsed / total);
}

export function computeColorStagePose(
  plan: ColorEpisodePlan,
  state: ColorMachineState,
): ColorStagePose {
  const idx = Math.min(state.stationIndex, plan.stations.length - 1);
  const st = plan.stations[idx];
  const fwd = colorHeadingForward(st.headingRad);
  const p = getColorPhaseProgress(state);
  const e = smooth01(p);

  if (state.phase === 'APPROACH') {
    const prevSt = idx > 0 ? plan.stations[idx - 1] : null;
    const prevFwd = prevSt ? colorHeadingForward(prevSt.headingRad) : fwd;
    const p0 = prevSt ? { x: prevSt.showcasePos.x + prevFwd.x * 6.5, z: prevSt.showcasePos.z + prevFwd.z * 6.5 } : plan.startPos;
    const h0 = prevSt ? prevSt.headingRad : plan.startHeadingRad;
    const pt = sampleHermiteSegment(p0, h0, st.entryPos, st.headingRad, e);
    return {
      x: pt.x,
      z: pt.z,
      rotY: pt.rotY,
      speedNorm: 0.62 + Math.sin(p * Math.PI) * 0.34,
      paintBlend: 0,
      spraying: false,
      showcase: false,
      fromHex: st.fromColor.hex,
      toHex: st.toColor.hex,
      activeColor: st.fromColor,
      activeStationIndex: idx,
    };
  }
  if (state.phase === 'SPRAY') {
    const x = st.entryPos.x + (st.exitPos.x - st.entryPos.x) * e;
    const z = st.entryPos.z + (st.exitPos.z - st.entryPos.z) * e;
    const blend = smooth01(clamp01((p - 0.04) / 0.68));
    return {
      x,
      z,
      rotY: st.headingRad,
      speedNorm: 0.38,
      paintBlend: blend,
      spraying: true,
      showcase: false,
      fromHex: st.fromColor.hex,
      toHex: st.toColor.hex,
      activeColor: blend >= 0.4 ? st.toColor : st.fromColor,
      activeStationIndex: idx,
    };
  }
  if (state.phase === 'SHOWCASE') {
    const x = st.exitPos.x + (st.showcasePos.x - st.exitPos.x) * e;
    const z = st.exitPos.z + (st.showcasePos.z - st.exitPos.z) * e;
    return {
      x,
      z,
      rotY: st.headingRad,
      speedNorm: Math.max(0.04, (1 - p) * 0.42),
      paintBlend: 1,
      spraying: false,
      showcase: true,
      fromHex: st.fromColor.hex,
      toHex: st.toColor.hex,
      activeColor: st.toColor,
      activeStationIndex: idx,
    };
  }
  const endDist = idx + 1 < plan.stations.length ? 6.5 : 18;
  return {
    x: st.showcasePos.x + fwd.x * endDist * e,
    z: st.showcasePos.z + fwd.z * endDist * e,
    rotY: st.headingRad,
    speedNorm: 0.7,
    paintBlend: 1,
    spraying: false,
    showcase: false,
    fromHex: st.fromColor.hex,
    toHex: st.toColor.hex,
    activeColor: st.toColor,
    activeStationIndex: idx,
  };
}

/** Pre-samples the curved tour centerline so overlapping props can be cleanly cleared during play. */
export function sampleColorTourCenterline(plan: ColorEpisodePlan): Vec2XZ[] {
  const pts: Vec2XZ[] = [];
  for (let i = 0; i < plan.stations.length; i++) {
    const st = plan.stations[i];
    const fwd = colorHeadingForward(st.headingRad);
    const prev = i > 0 ? plan.stations[i - 1] : null;
    const prevFwd = prev ? colorHeadingForward(prev.headingRad) : fwd;
    const p0 = prev
      ? { x: prev.showcasePos.x + prevFwd.x * 6.5, z: prev.showcasePos.z + prevFwd.z * 6.5 }
      : plan.startPos;
    const h0 = prev ? prev.headingRad : plan.startHeadingRad;
    for (let s = 0; s < 10; s++) {
      const pt = sampleHermiteSegment(p0, h0, st.entryPos, st.headingRad, s / 10);
      pts.push({ x: pt.x, z: pt.z });
    }
    pts.push({ x: st.entryPos.x, z: st.entryPos.z });
    pts.push({ x: st.x, z: st.z });
    pts.push({ x: st.showcasePos.x, z: st.showcasePos.z });
  }
  return pts;
}
