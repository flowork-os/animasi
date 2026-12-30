import type { RecordedFrame, RecordedLayer, Waypoint } from '../types.ts';

export function sampleWaypointPath(
  waypoints: readonly Waypoint[],
  distanceM: number,
  loop = true,
): { x: number; y?: number; z: number; rotY: number; rotationY: number; segmentIdx: number; totalLen: number; done: boolean; finished: boolean } {
  if (!waypoints || waypoints.length === 0) {
    return { x: 0, z: 0, rotY: 0, rotationY: 0, segmentIdx: 0, totalLen: 0, done: true, finished: true };
  }
  if (waypoints.length === 1) {
    const done = !loop;
    return { x: waypoints[0].x, y: waypoints[0].y, z: waypoints[0].z, rotY: 0, rotationY: 0, segmentIdx: 0, totalLen: 0, done, finished: done };
  }
  const segCount = loop ? waypoints.length : waypoints.length - 1;
  const segLens: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < segCount; i++) {
    const a = waypoints[i], b = waypoints[(i + 1) % waypoints.length];
    const l = Math.max(0.01, Math.hypot(b.x - a.x, b.z - a.z));
    segLens.push(l); totalLen += l;
  }
  let d = distanceM, done = false;
  if (loop) d = ((d % totalLen) + totalLen) % totalLen;
  else if (d >= totalLen) { d = totalLen; done = true; }
  else if (d < 0) d = 0;

  let acc = 0;
  for (let i = 0; i < segCount; i++) {
    const l = segLens[i];
    if (d <= acc + l || i === segCount - 1) {
      const t = Math.max(0, Math.min(1, (d - acc) / l));
      const a = waypoints[i], b = waypoints[(i + 1) % waypoints.length];
      const rotY = Math.atan2(-(b.x - a.x), -(b.z - a.z));
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y !== undefined && b.y !== undefined ? a.y + (b.y - a.y) * t : a.y,
        z: a.z + (b.z - a.z) * t,
        rotY, rotationY: rotY, segmentIdx: i, totalLen, done, finished: done,
      };
    }
    acc += l;
  }
  return { x: waypoints[0].x, z: waypoints[0].z, rotY: 0, rotationY: 0, segmentIdx: 0, totalLen, done, finished: done };
}

export function sampleRecordedLayer(
  layerOrFrames: RecordedLayer | RecordedFrame[],
  timeSec: number,
  loop = true,
): RecordedFrame | null {
  const frames = Array.isArray(layerOrFrames) ? layerOrFrames : layerOrFrames.frames;
  if (!frames || frames.length === 0) return null;
  if (frames.length === 1) return frames[0];
  const dur = Math.max(0.01, (Array.isArray(layerOrFrames) ? 0 : (layerOrFrames.durationSec || 0)) || frames[frames.length - 1].t || 1);
  const t = loop ? ((timeSec % dur) + dur) % dur : Math.max(0, Math.min(dur, timeSec));
  let lo = 0, hi = frames.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (frames[mid].t <= t) lo = mid; else hi = mid;
  }
  const a = frames[lo], b = frames[hi];
  const k = Math.max(0, Math.min(1, (t - a.t) / Math.max(0.0001, b.t - a.t)));
  return {
    t,
    x: a.x + (b.x - a.x) * k,
    y: a.y + (b.y - a.y) * k,
    z: a.z + (b.z - a.z) * k,
    rotY: a.rotY + Math.atan2(Math.sin(b.rotY - a.rotY), Math.cos(b.rotY - a.rotY)) * k,
    pitch: (a.pitch ?? 0) + ((b.pitch ?? 0) - (a.pitch ?? 0)) * k,
    roll: (a.roll ?? 0) + ((b.roll ?? 0) - (a.roll ?? 0)) * k,
    speed: (a.speed ?? 0) + ((b.speed ?? 0) - (a.speed ?? 0)) * k,
    horn: a.horn || b.horn,
    lightMode: a.lightMode,
    turnSignal: a.turnSignal,
  };
}
