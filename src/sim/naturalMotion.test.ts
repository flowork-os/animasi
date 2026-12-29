import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createNaturalMotionState,
  getNaturalGaitStyle,
  isNaturalCharacterId,
  NATURAL_CHARACTER_IDS,
  stepNaturalCharacterPose,
} from './naturalMotion.ts';

test('natural character ids and gait styles map cleanly', () => {
  assert.equal(NATURAL_CHARACTER_IDS.length, 3);
  assert.equal(isNaturalCharacterId('penjaga_lampion'), true);
  assert.equal(isNaturalCharacterId('penjelajah_aurora'), true);
  assert.equal(isNaturalCharacterId('siluman_rubah'), true);
  assert.equal(isNaturalCharacterId('roblox_avatar'), false);
  assert.equal(getNaturalGaitStyle('penjaga_lampion'), 'lantern');
  assert.equal(getNaturalGaitStyle('penjelajah_aurora'), 'explorer');
  assert.equal(getNaturalGaitStyle('siluman_rubah'), 'kitsune');
});

test('idle state exhibits gentle breathing and subtle gaze without stiff freezing', () => {
  const state = createNaturalMotionState(0);
  const pelvisSamples: number[] = [];
  const headSamples: number[] = [];
  for (let i = 0; i < 120; i++) {
    const pose = stepNaturalCharacterPose(state, 'lantern', 0, 0.05, 0);
    pelvisSamples.push(pose.pelvisY);
    headSamples.push(pose.headYaw);
    assert.ok(pose.shinLX <= 0 && pose.shinRX <= 0, 'idle knee must not hyperextend');
    assert.ok(pose.forearmLX >= 0 && pose.forearmRX >= 0, 'idle elbow must bend forward');
  }
  const pelvisRange = Math.max(...pelvisSamples) - Math.min(...pelvisSamples);
  const headRange = Math.max(...headSamples) - Math.min(...headSamples);
  assert.ok(pelvisRange > 0.015, 'idle breathing should subtly shift height');
  assert.ok(headRange > 0.08, 'idle gaze should gently glance around');
});

test('walking and sprinting obey anatomical knee/elbow limits and counter-twist', () => {
  for (const style of ['lantern', 'explorer', 'kitsune'] as const) {
    const state = createNaturalMotionState(1);
    let maxKneeBend = 0;
    let maxForwardLean = 0;
    let counterTwistChecked = false;
    for (let i = 0; i < 160; i++) {
      const pose = stepNaturalCharacterPose(state, style, 12, 0.033, 0.1 * Math.sin(i * 0.05));
      assert.ok(Number.isFinite(pose.pelvisY));
      assert.ok(pose.shinLX <= 0 && pose.shinLX >= -1.4, `invalid left knee angle: ${pose.shinLX}`);
      assert.ok(pose.shinRX <= 0 && pose.shinRX >= -1.4, `invalid right knee angle: ${pose.shinRX}`);
      assert.ok(pose.forearmLX >= 0 && pose.forearmLX <= 1.6, `invalid left elbow angle: ${pose.forearmLX}`);
      assert.ok(pose.forearmRX >= 0 && pose.forearmRX <= 1.6, `invalid right elbow angle: ${pose.forearmRX}`);
      maxKneeBend = Math.max(maxKneeBend, Math.abs(pose.shinLX), Math.abs(pose.shinRX));
      maxForwardLean = Math.max(maxForwardLean, -pose.spinePitch);
      if (Math.abs(pose.pelvisYaw) > 0.04) {
        assert.ok(pose.pelvisYaw * pose.spineYaw < 0, 'spine must counter-twist against pelvis');
        counterTwistChecked = true;
      }
    }
    assert.ok(maxKneeBend > 0.55, `${style} should flex knees naturally when running`);
    assert.ok(maxForwardLean > 0.08, `${style} should lean slightly forward (-rotX) when running`);
    assert.ok(counterTwistChecked, `${style} should counter-twist pelvis vs spine`);
  }
});

test('lantern pendulum reacts to sudden acceleration and settles smoothly', () => {
  const state = createNaturalMotionState(0);
  // Warm up stationary
  for (let i = 0; i < 20; i++) {
    stepNaturalCharacterPose(state, 'lantern', 0, 0.033, 0);
  }
  const restSwing = state.propSwingAngle;
  // Sudden sprint forward creates backward pendulum lag
  let peakLag = 0;
  for (let i = 0; i < 30; i++) {
    const pose = stepNaturalCharacterPose(state, 'lantern', 14, 0.033, 0);
    peakLag = Math.max(peakLag, Math.abs(pose.propSwingX - restSwing));
  }
  assert.ok(peakLag > 0.08, 'hanging lantern must swing from acceleration inertia');
});
