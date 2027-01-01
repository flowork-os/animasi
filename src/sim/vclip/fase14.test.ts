import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAR_FORWARD_SPEED_MPS,
  LANE_DASH_REPEAT_M,
  PROP_WRAP_HALF_Z_M,
  ROADSIDE_POST_REPEAT_M,
  VCLIP_CAMERAS,
  computeForwardScrollZ,
  computeRepeatScrollOffset,
  computeScrollingPropZ,
  computeUvScrollOffset,
  wrapCoord,
} from './index.ts';
import { VCLIP_CAMERAS_PLUGINS } from '../../vclip/registry.generated.ts';
import { evaluateFase14CameraPose, type Fase14CameraId } from '../../vclip/cameras/fase14Cameras.ts';

const FASE14_CAM_IDS: Fase14CameraId[] = [
  'foreground_prop_reveal',
  'low_chase_side_pan',
  'through_object_peek',
  'pullback_env_reveal',
  'diagonal_leading_track',
  'over_shoulder_follow',
];

test('Fase 14 motion helpers scroll forward deterministically toward -Z world offset', () => {
  assert.equal(computeForwardScrollZ(2, true, false), 2 * CAR_FORWARD_SPEED_MPS);
  assert.equal(computeForwardScrollZ(2, false, true, 1.8), 3.6);
  assert.equal(computeForwardScrollZ(2, false, false, 1.8), 0);
  assert.equal(computeForwardScrollZ(-3, true, false), 0);

  // Increasing scrollZ must move props backward (-Z) so +Z facing cars/actors travel forward
  const z0 = computeScrollingPropZ(10, 0, PROP_WRAP_HALF_Z_M);
  const z1 = computeScrollingPropZ(10, 4, PROP_WRAP_HALF_Z_M);
  assert.equal(z0, 10);
  assert.equal(z1, 6);

  // Repeating offsets stay in (-repeatMeters, 0] and match identically on repeated scrub
  const o1 = computeRepeatScrollOffset(13.5, LANE_DASH_REPEAT_M);
  const o2 = computeRepeatScrollOffset(13.5, LANE_DASH_REPEAT_M);
  assert.equal(o1, o2);
  assert.ok(o1 <= 0 && o1 > -LANE_DASH_REPEAT_M);

  const uv1 = computeUvScrollOffset(7.5, 6.0);
  const uv2 = computeUvScrollOffset(7.5, 6.0);
  assert.equal(uv1, uv2);
  assert.ok(uv1 <= 0 && uv1 > -1);

  const p1 = computeRepeatScrollOffset(25.0, ROADSIDE_POST_REPEAT_M);
  assert.ok(p1 <= 0 && p1 > -ROADSIDE_POST_REPEAT_M);
  assert.equal(computeRepeatScrollOffset(0, LANE_DASH_REPEAT_M), 0);

  // Wrapping keeps coordinates strictly within [-halfSpan, +halfSpan)
  for (const raw of [-200, -48.1, -48, 0, 47.99, 48, 123.4]) {
    const w = wrapCoord(raw, PROP_WRAP_HALF_Z_M);
    assert.ok(w >= -PROP_WRAP_HALF_Z_M && w < PROP_WRAP_HALF_Z_M);
  }
});

test('Fase 14 registers all 22 cameras and 6 new camera plugins cleanly', () => {
  assert.equal(VCLIP_CAMERAS.length, 22);
  const catalogIds = new Set<string>(VCLIP_CAMERAS.map((c) => c.id));
  const pluginIds = new Set<string>(VCLIP_CAMERAS_PLUGINS.map((c) => c.id));
  for (const id of FASE14_CAM_IDS) {
    assert.ok(catalogIds.has(id), `missing catalog entry for ${id}`);
    assert.ok(pluginIds.has(id), `missing plugin manifest for ${id}`);
  }
});

test('Fase 14 new moving cameras stay above ground with zero clipping and deterministic poses', () => {
  const focuses = [
    { x: -2.35, y: 1.24, z: 0, isCar: true },
    { x: 1.05, y: 1.26, z: -0.3, isCar: false },
  ];
  const samples = [0, 0.25, 0.5, 0.75, 1];
  for (const id of FASE14_CAM_IDS) {
    for (const f of focuses) {
      for (const isPortrait of [false, true]) {
        const start = evaluateFase14CameraPose(id, f, 0, isPortrait);
        const end = evaluateFase14CameraPose(id, f, 1, isPortrait);
        const moved = Math.hypot(end.pos.x - start.pos.x, end.pos.y - start.pos.y, end.pos.z - start.pos.z);
        assert.ok(moved > 0.5, `${id} should visibly move across segment`);

        for (const p of samples) {
          const a = evaluateFase14CameraPose(id, f, p, isPortrait);
          const b = evaluateFase14CameraPose(id, f, p, isPortrait);
          assert.deepEqual(a, b);
          assert.ok(a.pos.y >= 0.38, `${id} dipped below ground clearance: y=${a.pos.y}`);
          assert.ok(a.fov >= 28 && a.fov <= 64, `${id} FOV out of sane cinematic range: ${a.fov}`);
        }
      }
    }
  }
});
