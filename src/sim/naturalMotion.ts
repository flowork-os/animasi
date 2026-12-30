export interface NaturalMotionState {
  phase: number;
  idlePhase: number;
  speedSmoothed: number;
  blend: number;
}

export type NaturalGaitStyle = 'hero' | 'ninja' | 'robot' | 'titan' | 'mystic' | 'civilian';

export interface NaturalCharacterPose {
  legSwing: number;
  armSwing: number;
  bodyBob: number;
  bodyLean: number;
  torsoTwist: number;
  idleBreath: number;
  pelvisY: number;
  pelvisX: number;
  pelvisPitch: number;
  pelvisYaw: number;
  pelvisRoll: number;
  spinePitch: number;
  spineYaw: number;
  spineRoll: number;
  spineScaleY: number;
  headPitch: number;
  headYaw: number;
  headRoll: number;
  thighLX: number;
  thighRX: number;
  shinLX: number;
  shinRX: number;
  footLX: number;
  footRX: number;
  upperArmLX: number;
  upperArmLZ: number;
  upperArmRX: number;
  upperArmRZ: number;
  forearmLX: number;
  forearmRX: number;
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

const NATURAL_CHARACTER_IDS = new Set([
  'citizen',
  'ninja_unit',
  'robot_unit',
  'monster_titan',
  'penjaga_lampion',
  'penjelajah_aurora',
  'satria_bintang',
  'siluman_rubah',
  'roblox_avatar',
]);

export function isNaturalCharacterId(assetId: string): boolean {
  return NATURAL_CHARACTER_IDS.has(assetId);
}

export function getNaturalGaitStyle(assetId: string): NaturalGaitStyle {
  if (assetId === 'ninja_unit') return 'ninja';
  if (assetId === 'robot_unit') return 'robot';
  if (assetId === 'monster_titan') return 'titan';
  if (assetId === 'penjaga_lampion' || assetId === 'penjelajah_aurora' || assetId === 'siluman_rubah') return 'mystic';
  if (assetId === 'satria_bintang') return 'hero';
  return 'civilian';
}

export function createNaturalMotionState(_seed = 0): NaturalMotionState {
  return { phase: _seed * 0.1, idlePhase: _seed * 0.05, speedSmoothed: 0, blend: 0 };
}

export function stepNaturalCharacterPose(
  state: NaturalMotionState,
  styleOrSpeed: NaturalGaitStyle | number = 'civilian',
  speedOrDt = 0,
  dtArg = 0.016,
  _yaw = 0,
  _attacking = false,
): NaturalCharacterPose {
  const style: NaturalGaitStyle = typeof styleOrSpeed === 'string' ? styleOrSpeed : 'civilian';
  const speed = typeof styleOrSpeed === 'string' ? speedOrDt : styleOrSpeed;
  const dt = typeof styleOrSpeed === 'string' ? dtArg : speedOrDt;

  const safeDt = Math.min(0.05, Math.max(0, dt));
  state.speedSmoothed += (Math.abs(speed) - state.speedSmoothed) * Math.min(1, safeDt * 10);
  const targetBlend = Math.min(1, state.speedSmoothed / 3.5);
  state.blend += (targetBlend - state.blend) * Math.min(1, safeDt * 10);
  const freq = style === 'ninja' ? 11.5 : style === 'titan' ? 5.2 : style === 'robot' ? 7.2 : 8.8;
  state.phase += safeDt * (0.4 + state.blend * freq);
  state.idlePhase += safeDt * 2.1;

  const b = state.blend;
  const amp = style === 'titan' ? 0.55 : style === 'robot' ? 0.42 : style === 'ninja' ? 0.78 : 0.62;
  const s = Math.sin(state.phase);
  const c = Math.cos(state.phase);
  const breath = Math.sin(state.idlePhase) * 0.025 * (1 - b);
  const legSwing = s * amp * b;
  const armSwing = -s * amp * 0.85 * b;
  const bodyBob = Math.abs(c) * (style === 'titan' ? 0.14 : 0.08) * b;
  const bodyLean = (style === 'ninja' ? 0.24 : 0.09) * b;
  const torsoTwist = s * 0.08 * b;

  return {
    legSwing,
    armSwing,
    bodyBob,
    bodyLean,
    torsoTwist,
    idleBreath: breath,
    pelvisY: bodyBob,
    pelvisX: c * 0.025 * b,
    pelvisPitch: bodyLean * 0.35,
    pelvisYaw: -torsoTwist * 0.7,
    pelvisRoll: c * 0.03 * b,
    spinePitch: bodyLean * 0.65 + breath * 0.4,
    spineYaw: torsoTwist,
    spineRoll: -c * 0.025 * b,
    spineScaleY: 1 + breath,
    headPitch: -bodyLean * 0.45 + Math.sin(state.idlePhase * 0.7) * 0.03 * (1 - b),
    headYaw: -torsoTwist * 0.5,
    headRoll: c * 0.02 * b,
    thighLX: legSwing,
    thighRX: -legSwing,
    shinLX: Math.max(0, -c) * 0.55 * b,
    shinRX: Math.max(0, c) * 0.55 * b,
    footLX: -legSwing * 0.25,
    footRX: legSwing * 0.25,
    upperArmLX: armSwing,
    upperArmLZ: 0.08 + breath * 0.5,
    upperArmRX: -armSwing,
    upperArmRZ: -0.08 - breath * 0.5,
    forearmLX: -0.22 * b - 0.12,
    forearmRX: -0.22 * b - 0.12,
    propSwingX: Math.sin(state.phase * 1.1) * 0.08 * b,
    propSwingZ: Math.cos(state.phase * 0.9) * 0.05 * b,
    tail1X: Math.sin(state.idlePhase * 1.4) * 0.08 + 0.15 * b,
    tail1Z: Math.cos(state.phase * 0.8) * 0.12 * (0.4 + b * 0.6),
    tail2X: Math.cos(state.idlePhase * 1.4) * 0.09,
    tail2Z: Math.sin(state.phase * 0.8) * 0.18 * (0.4 + b * 0.6),
    foxTail1X: Math.sin(state.idlePhase * 1.6) * 0.12,
    foxTail1Y: Math.cos(state.phase * 0.9) * 0.22,
    foxTail2X: Math.cos(state.idlePhase * 1.6) * 0.14,
    foxTail2Y: Math.sin(state.phase * 0.9) * 0.26,
    earLX: Math.sin(state.idlePhase * 2.1) * 0.06,
    earLZ: 0.04,
    earRX: Math.cos(state.idlePhase * 1.9) * 0.06,
    earRZ: -0.04,
  };
}
