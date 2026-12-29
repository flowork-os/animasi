/**
 * Pure procedural kinematics solver for natural multi-joint character animation.
 *
 * Coordinate convention (matches FLOW-ANIMATION Three.js rigs facing -Z):
 * - Forward = -Z, Right = +X, Up = +Y.
 * - Limbs extend downward along local -Y:
 *     +rotX swings tip FORWARD (-Z), -rotX swings tip BACKWARD (+Z).
 *     Knee flexion (shin bends backward) is ALWAYS <= 0.
 *     Elbow flexion (forearm bends forward) is ALWAYS >= 0.
 * - Spine & head extend upward along local +Y:
 *     -rotX leans/nods FORWARD (-Z), +rotX leans/looks BACKWARD (+Z).
 * - Trailing tails/scarves extend downward along local -Y:
 *     -rotX streams BACKWARD (+Z).
 */

export type NaturalGaitStyle = 'lantern' | 'explorer' | 'kitsune';

export interface NaturalMotionState {
  phase: number;
  idleTime: number;
  blendSpeed: number;
  turnVel: number;
  lastHeading: number | null;
  propSwingAngle: number;
  propSwingVel: number;
  propRollAngle: number;
  propRollVel: number;
  tailWavePhase: number;
  earTwitchTimer: number;
  earTwitchAmount: number;
}

export interface NaturalPoseFrame {
  // Pelvis / root offset relative to ground pivot
  pelvisY: number;
  pelvisX: number;
  pelvisYaw: number;
  pelvisRoll: number;
  pelvisPitch: number;
  // Spine counter-twist, lean & breathing
  spinePitch: number;
  spineYaw: number;
  spineRoll: number;
  spineScaleY: number;
  // Head stabilization & curious gaze
  headPitch: number;
  headYaw: number;
  headRoll: number;
  // Articulated legs (thigh, shin/knee <= 0, foot/ankle)
  thighLX: number;
  thighRX: number;
  shinLX: number;
  shinRX: number;
  footLX: number;
  footRX: number;
  // Articulated arms (upper arm + elbow >= 0)
  upperArmLX: number;
  upperArmRX: number;
  upperArmLZ: number;
  upperArmRZ: number;
  forearmLX: number;
  forearmRX: number;
  // Secondary motion (lantern pendulum, flowing scarves/tails, ears)
  propSwingX: number;
  propSwingZ: number;
  tail1X: number;
  tail1Z: number;
  tail2X: number;
  tail2Z: number;
  foxTail1X: number;
  foxTail1Y: number;
  foxTail2X: number;
  foxTail2Y: number;
  earLX: number;
  earLZ: number;
  earRX: number;
  earRZ: number;
}

export const NATURAL_CHARACTER_IDS = [
  'penjaga_lampion',
  'penjelajah_aurora',
  'siluman_rubah',
] as const;

export type NaturalCharacterId = (typeof NATURAL_CHARACTER_IDS)[number];

export function isNaturalCharacterId(assetId: string | undefined | null): assetId is NaturalCharacterId {
  return (
    assetId === 'penjaga_lampion' ||
    assetId === 'penjelajah_aurora' ||
    assetId === 'siluman_rubah'
  );
}

export function getNaturalGaitStyle(assetId: string | undefined | null): NaturalGaitStyle {
  if (assetId === 'penjelajah_aurora') return 'explorer';
  if (assetId === 'siluman_rubah') return 'kitsune';
  return 'lantern';
}

export function createNaturalMotionState(seed = 0): NaturalMotionState {
  const safeSeed = Number.isFinite(seed) ? Math.abs(seed) : 0;
  return {
    phase: safeSeed * 0.73,
    idleTime: safeSeed * 1.19,
    blendSpeed: 0,
    turnVel: 0,
    lastHeading: null,
    propSwingAngle: 0,
    propSwingVel: 0,
    propRollAngle: 0,
    propRollVel: 0,
    tailWavePhase: safeSeed * 0.91,
    earTwitchTimer: 2.2 + (safeSeed % 2.4),
    earTwitchAmount: 0,
  };
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function shortestAngleDiff(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

interface GaitParams {
  walkSpeedRef: number;
  runSpeedRef: number;
  baseFreq: number;
  freqPerSpeed: number;
  maxFreq: number;
  thighAmpWalk: number;
  thighAmpRun: number;
  kneeSwingAmp: number;
  kneeContactDip: number;
  bobWalk: number;
  bobRun: number;
  swayAmp: number;
  leanWalk: number;
  leanRun: number;
  armSwingWalk: number;
  armSwingRun: number;
  elbowIdle: number;
  elbowRun: number;
  breathRate: number;
}

const GAIT_PARAMS: Record<NaturalGaitStyle, GaitParams> = {
  lantern: {
    walkSpeedRef: 5.5,
    runSpeedRef: 13.5,
    baseFreq: 4.8,
    freqPerSpeed: 0.42,
    maxFreq: 10.6,
    thighAmpWalk: 0.44,
    thighAmpRun: 0.68,
    kneeSwingAmp: 0.62,
    kneeContactDip: 0.14,
    bobWalk: 0.055,
    bobRun: 0.105,
    swayAmp: 0.032,
    leanWalk: 0.04,
    leanRun: 0.12,
    armSwingWalk: 0.34,
    armSwingRun: 0.52,
    elbowIdle: 0.24,
    elbowRun: 0.72,
    breathRate: 1.85,
  },
  explorer: {
    walkSpeedRef: 6.0,
    runSpeedRef: 15.0,
    baseFreq: 5.4,
    freqPerSpeed: 0.48,
    maxFreq: 12.2,
    thighAmpWalk: 0.52,
    thighAmpRun: 0.82,
    kneeSwingAmp: 0.78,
    kneeContactDip: 0.18,
    bobWalk: 0.068,
    bobRun: 0.132,
    swayAmp: 0.028,
    leanWalk: 0.065,
    leanRun: 0.19,
    armSwingWalk: 0.46,
    armSwingRun: 0.74,
    elbowIdle: 0.32,
    elbowRun: 1.05,
    breathRate: 2.15,
  },
  kitsune: {
    walkSpeedRef: 5.8,
    runSpeedRef: 16.0,
    baseFreq: 5.8,
    freqPerSpeed: 0.52,
    maxFreq: 13.0,
    thighAmpWalk: 0.54,
    thighAmpRun: 0.88,
    kneeSwingAmp: 0.86,
    kneeContactDip: 0.22,
    bobWalk: 0.082,
    bobRun: 0.16,
    swayAmp: 0.042,
    leanWalk: 0.085,
    leanRun: 0.23,
    armSwingWalk: 0.48,
    armSwingRun: 0.76,
    elbowIdle: 0.38,
    elbowRun: 1.12,
    breathRate: 2.35,
  },
};

function computeLegAngles(
  phi: number,
  moveBlend: number,
  runBlend: number,
  p: GaitParams,
): { thigh: number; shin: number; foot: number } {
  const s = Math.sin(phi);
  const c = Math.cos(phi);
  // Slight asymmetric stride curve: snappy swing forward, steady push backward
  const strideWave = s + 0.14 * Math.sin(2 * phi);
  const thighAmp = (p.thighAmpWalk + (p.thighAmpRun - p.thighAmpWalk) * runBlend) * moveBlend;
  const thigh = strideWave * thighAmp;

  // Swing-phase knee lift peaks while leg moves forward (c > 0)
  const swingLift = Math.pow(Math.max(0, c), 1.35);
  // Loading-response cushion dip right after heel contact (s near +1)
  const contactDip = Math.pow(Math.max(0, s), 2.0) * p.kneeContactDip;
  const idleSoftKnee = 0.045;
  const kneeMagnitude =
    idleSoftKnee +
    (swingLift * p.kneeSwingAmp * (0.72 + 0.46 * runBlend) + contactDip) * moveBlend;
  // Local -rotX bends lower leg BACKWARD (anatomically valid human knee)
  const shin = -clamp(kneeMagnitude, 0, 1.38);

  // Heel strike lifts toes up (+rotX); push-off points toes down (-rotX)
  const foot = (s * 0.22 - c * 0.16) * moveBlend;
  return { thigh, shin, foot };
}

/**
 * Advances motion state and returns a smooth, anatomically coherent articulated pose.
 * Safe for any dt >= 0 and handles idle, walk, sprint, turning, and celebratory states.
 */
export function stepNaturalCharacterPose(
  state: NaturalMotionState,
  style: NaturalGaitStyle,
  rawSpeed: number,
  dtRaw: number,
  heading?: number,
  celebrating = false,
): NaturalPoseFrame {
  const dt = clamp(Number.isFinite(dtRaw) ? dtRaw : 0, 0, 0.08);
  const speed = Number.isFinite(rawSpeed) ? Math.abs(rawSpeed) : 0;
  const p = GAIT_PARAMS[style];

  // Exponential speed smoothing so starts/stops ease organically
  const prevBlendSpeed = state.blendSpeed;
  const speedAlpha = 1 - Math.exp(-9.5 * dt);
  state.blendSpeed += (speed - state.blendSpeed) * speedAlpha;
  const accel = dt > 1e-4 ? clamp((state.blendSpeed - prevBlendSpeed) / dt, -30, 30) : 0;

  // Estimate yaw angular velocity for natural turning bank & lantern lateral sway
  if (typeof heading === 'number' && Number.isFinite(heading)) {
    if (state.lastHeading !== null && dt > 1e-4) {
      const rawTurn = clamp(shortestAngleDiff(state.lastHeading, heading) / dt, -7, 7);
      state.turnVel += (rawTurn - state.turnVel) * (1 - Math.exp(-10 * dt));
    }
    state.lastHeading = heading;
  } else {
    state.turnVel *= Math.exp(-8 * dt);
  }

  const moveBlend = clamp(state.blendSpeed / 1.4, 0, 1);
  const runBlend = clamp((state.blendSpeed - p.walkSpeedRef) / (p.runSpeedRef - p.walkSpeedRef), 0, 1);

  const strideFreq =
    state.blendSpeed > 0.12
      ? clamp(p.baseFreq + state.blendSpeed * p.freqPerSpeed, p.baseFreq * 0.75, p.maxFreq)
      : 0;
  state.phase += strideFreq * dt;
  if (state.phase > Math.PI * 200) state.phase %= Math.PI * 2;

  state.idleTime += dt;
  if (state.idleTime > 1000) state.idleTime %= Math.PI * 20;

  state.tailWavePhase += dt * (2.3 + moveBlend * 3.8 + runBlend * 2.8);
  if (state.tailWavePhase > Math.PI * 200) state.tailWavePhase %= Math.PI * 2;

  // Occasional realistic ear twitch for kitsune character
  state.earTwitchTimer -= dt;
  if (state.earTwitchTimer <= 0) {
    state.earTwitchTimer = 2.4 + Math.abs(Math.sin(state.idleTime * 1.37)) * 2.8;
    state.earTwitchAmount = 1;
  }
  state.earTwitchAmount = Math.max(0, state.earTwitchAmount - dt * 5.2);

  // Damped pendulum physics for the hanging lantern (lags behind acceleration & stride!)
  const lanternTargetX = clamp(
    -accel * 0.022 - moveBlend * 0.08 + Math.sin(state.phase - 0.5) * 0.12 * moveBlend,
    -0.55,
    0.55,
  );
  const lanternTargetZ = clamp(
    state.turnVel * 0.085 + Math.cos(state.phase * 0.5) * 0.04 * moveBlend + Math.sin(state.idleTime * 1.4) * 0.045,
    -0.5,
    0.5,
  );
  const stiffness = 26;
  const damping = 5.4;
  state.propSwingVel += ((lanternTargetX - state.propSwingAngle) * stiffness - state.propSwingVel * damping) * dt;
  state.propSwingAngle = clamp(state.propSwingAngle + state.propSwingVel * dt, -0.68, 0.68);
  state.propRollVel += ((lanternTargetZ - state.propRollAngle) * stiffness - state.propRollVel * damping) * dt;
  state.propRollAngle = clamp(state.propRollAngle + state.propRollVel * dt, -0.62, 0.62);

  const phi = state.phase;
  const idleBreath = Math.sin(state.idleTime * p.breathRate);
  const idleSway = Math.sin(state.idleTime * 0.78);
  const idleGlance = Math.sin(state.idleTime * 0.55) * 0.11 + Math.sin(state.idleTime * 1.13) * 0.04;

  // Pelvis double-frequency stride bob + lateral weight shift
  const bobAmp = p.bobWalk + (p.bobRun - p.bobWalk) * runBlend;
  const strideBob = (Math.abs(Math.sin(phi)) * 2 - 0.85) * bobAmp * moveBlend;
  const pelvisY = strideBob + idleBreath * 0.014 * (1 - moveBlend * 0.6);
  const pelvisX = Math.sin(phi) * p.swayAmp * moveBlend + idleSway * 0.018 * (1 - moveBlend);
  const pelvisYaw = Math.sin(phi) * (0.095 + 0.055 * runBlend) * moveBlend;
  const pelvisRoll =
    Math.cos(phi) * (0.032 + 0.018 * runBlend) * moveBlend +
    idleSway * 0.018 * (1 - moveBlend);
  const pelvisPitch = (style === 'kitsune' ? -0.04 : -0.015) * moveBlend;

  // Spine counter-rotates against hips (classic natural human contrapposto!)
  const leanTarget = (p.leanWalk + (p.leanRun - p.leanWalk) * runBlend) * moveBlend;
  const spinePitch = -leanTarget + idleBreath * 0.022 * (1 - moveBlend * 0.5);
  const spineYaw = -pelvisYaw * 1.28;
  const spineRoll = -pelvisRoll * 0.65 - clamp(state.turnVel * 0.045, -0.14, 0.14) * moveBlend;
  const spineScaleY = 1 + idleBreath * 0.018;

  // Head counter-stabilizes gaze & subtly looks into turns
  const headYaw =
    clamp(state.turnVel * 0.14, -0.32, 0.32) * moveBlend +
    -spineYaw * 0.48 +
    idleGlance * (1 - moveBlend * 0.82);
  const headPitch =
    leanTarget * 0.58 +
    Math.sin(state.idleTime * 0.92) * 0.032 * (1 - moveBlend) +
    Math.abs(Math.cos(phi)) * 0.025 * moveBlend;
  const headRoll = -spineRoll * 0.55 + Math.sin(state.idleTime * 0.62) * 0.03 * (1 - moveBlend);

  // Articulated legs
  const legL = computeLegAngles(phi, moveBlend, runBlend, p);
  const legR = computeLegAngles(phi + Math.PI, moveBlend, runBlend, p);

  // Arms swing opposite to legs (+0.08 outward natural clearance)
  const armAmp = (p.armSwingWalk + (p.armSwingRun - p.armSwingWalk) * runBlend) * moveBlend;
  const armSwingL = -Math.sin(phi) * armAmp;
  const armSwingR = Math.sin(phi) * armAmp;
  const idleArmBreath = idleBreath * 0.028;

  let upperArmLX = armSwingL + idleArmBreath;
  let upperArmRX = armSwingR - idleArmBreath;
  let forearmLX = clamp(
    p.elbowIdle + (p.elbowRun - p.elbowIdle) * runBlend * moveBlend + Math.max(0, armSwingL) * 0.42,
    0.1,
    1.55,
  );
  let forearmRX = clamp(
    p.elbowIdle + (p.elbowRun - p.elbowIdle) * runBlend * moveBlend + Math.max(0, armSwingR) * 0.42,
    0.1,
    1.55,
  );

  // Lantern Keeper holds the right bamboo lantern staff steadily raised forward while walking/standing!
  if (style === 'lantern') {
    const holdPitch = 0.68 + Math.sin(phi) * 0.075 * moveBlend + idleBreath * 0.03;
    upperArmRX = holdPitch * 0.85 + armSwingR * 0.15;
    forearmRX = clamp(0.62 + Math.cos(phi) * 0.05 * moveBlend, 0.32, 1.1);
  }

  // Slight natural shoulder abduction so arms never clip torso
  const upperArmLZ = -(0.09 + 0.045 * moveBlend + idleBreath * 0.018);
  const upperArmRZ = 0.09 + 0.045 * moveBlend + idleBreath * 0.018;

  if (celebrating) {
    const hop = Math.abs(Math.sin(state.idleTime * 5.8));
    return {
      pelvisY: hop * 0.38,
      pelvisX: 0,
      pelvisYaw: Math.sin(state.idleTime * 3.1) * 0.18,
      pelvisRoll: Math.sin(state.idleTime * 2.9) * 0.06,
      pelvisPitch: -0.04,
      spinePitch: 0.05,
      spineYaw: Math.sin(state.idleTime * 3.1) * -0.14,
      spineRoll: 0,
      spineScaleY: 1.02,
      headPitch: 0.12 + hop * 0.06,
      headYaw: Math.sin(state.idleTime * 2.4) * 0.22,
      headRoll: Math.sin(state.idleTime * 3.0) * 0.08,
      thighLX: 0.18 * hop,
      thighRX: -0.18 * hop,
      shinLX: -0.32 * (1 - hop * 0.4),
      shinRX: -0.32 * (1 - hop * 0.4),
      footLX: 0.1,
      footRX: 0.1,
      upperArmLX: 2.35 + Math.sin(state.idleTime * 7.2) * 0.22,
      upperArmRX: style === 'lantern' ? 1.65 : 2.35 - Math.sin(state.idleTime * 7.2) * 0.22,
      upperArmLZ: -0.22,
      upperArmRZ: 0.22,
      forearmLX: 0.35,
      forearmRX: 0.45,
      propSwingX: -0.22 + Math.sin(state.idleTime * 6.5) * 0.18,
      propSwingZ: Math.cos(state.idleTime * 5.0) * 0.16,
      tail1X: -0.45 - Math.sin(state.tailWavePhase) * 0.16,
      tail1Z: Math.cos(state.tailWavePhase * 0.8) * 0.12,
      tail2X: -0.28 - Math.sin(state.tailWavePhase - 0.9) * 0.22,
      tail2Z: Math.cos(state.tailWavePhase * 0.8 - 0.9) * 0.18,
      foxTail1X: -0.4 + Math.sin(state.tailWavePhase) * 0.15,
      foxTail1Y: Math.sin(state.tailWavePhase * 0.9) * 0.35,
      foxTail2X: -0.25 + Math.cos(state.tailWavePhase - 0.8) * 0.18,
      foxTail2Y: Math.sin(state.tailWavePhase * 0.9 - 0.8) * 0.48,
      earLX: 0.14,
      earLZ: -0.18,
      earRX: 0.14,
      earRZ: 0.18,
    };
  }

  // Lagged flowing scarf / ribbon / cloak wave (2-segment S-curve!)
  const w = state.tailWavePhase;
  const tailLift = 0.22 + moveBlend * 0.42 + runBlend * 0.26;
  const tailAmp = 0.065 + moveBlend * 0.13 + runBlend * 0.09;
  const tail1X = -(tailLift + Math.sin(w) * tailAmp);
  const tail1Z = Math.cos(w * 0.72) * (0.04 + moveBlend * 0.08) + clamp(state.turnVel * 0.08, -0.22, 0.22);
  const tail2X = -(0.12 + moveBlend * 0.18 + Math.sin(w - 0.95) * (tailAmp * 1.45));
  const tail2Z = Math.cos(w * 0.72 - 0.95) * (0.05 + moveBlend * 0.11);

  // Twin Kitsune fox tails ripple lazily when idle, stream horizontally when sprinting
  const foxTail1X = -(0.34 + moveBlend * 0.36 + runBlend * 0.18) + Math.sin(w * 0.85) * 0.09;
  const foxTail1Y = Math.sin(w * 0.68) * (0.18 + moveBlend * 0.16) + clamp(state.turnVel * 0.1, -0.25, 0.25);
  const foxTail2X = -0.18 + Math.sin(w * 0.85 - 0.9) * (0.11 + moveBlend * 0.1);
  const foxTail2Y = Math.sin(w * 0.68 - 0.9) * (0.24 + moveBlend * 0.2);

  // Fox ears flatten slightly back during sprint & twitch organically when idle
  const twitch = Math.sin(state.earTwitchAmount * Math.PI * 3) * state.earTwitchAmount * 0.28;
  const earBack = -(0.06 + runBlend * 0.28);
  const earLX = earBack + twitch;
  const earRX = earBack - twitch * 0.45;
  const earLZ = -0.06 - twitch * 0.35;
  const earRZ = 0.06 + twitch * 0.25;

  return {
    pelvisY,
    pelvisX,
    pelvisYaw,
    pelvisRoll,
    pelvisPitch,
    spinePitch,
    spineYaw,
    spineRoll,
    spineScaleY,
    headPitch,
    headYaw,
    headRoll,
    thighLX: legL.thigh,
    thighRX: legR.thigh,
    shinLX: legL.shin,
    shinRX: legR.shin,
    footLX: legL.foot,
    footRX: legR.foot,
    upperArmLX,
    upperArmRX,
    upperArmLZ,
    upperArmRZ,
    forearmLX,
    forearmRX,
    propSwingX: state.propSwingAngle,
    propSwingZ: state.propRollAngle,
    tail1X,
    tail1Z,
    tail2X,
    tail2Z,
    foxTail1X,
    foxTail1Y,
    foxTail2X,
    foxTail2Y,
    earLX,
    earLZ,
    earRX,
    earRZ,
  };
}
