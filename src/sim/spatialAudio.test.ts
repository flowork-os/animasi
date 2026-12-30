import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  SPATIAL_AUDIO_RADII,
  computeDistanceAttenuation,
  computeDistanceBetween,
  computeSpatialGain,
} from './spatialAudio.ts';

describe('spatialAudio radius attenuation', () => {
  it('keeps gain at 1.0 inside inner radius and fades smoothly to 0.0 at outer radius', () => {
    for (const [preset, spec] of Object.entries(SPATIAL_AUDIO_RADII) as Array<
      [keyof typeof SPATIAL_AUDIO_RADII, (typeof SPATIAL_AUDIO_RADII)[keyof typeof SPATIAL_AUDIO_RADII]]
    >) {
      assert.equal(computeDistanceAttenuation(0, preset), 1);
      assert.equal(computeDistanceAttenuation(spec.inner, preset), 1);
      const mid = (spec.inner + spec.outer) / 2;
      const midGain = computeDistanceAttenuation(mid, preset);
      assert.ok(midGain > 0 && midGain < 1, `${preset} midGain=${midGain}`);
      assert.equal(computeDistanceAttenuation(spec.outer, preset), 0);
      assert.equal(computeDistanceAttenuation(spec.outer + 50, preset), 0);
    }
  });

  it('decreases monotonically as distance grows', () => {
    let prev = 1;
    for (let d = 0; d <= 120; d += 10) {
      const g = computeDistanceAttenuation(d, 'explosion');
      assert.ok(g <= prev + 1e-9, `gain at ${d} (${g}) should be <= ${prev}`);
      prev = g;
    }
  });

  it('handles negative, NaN, and Infinity distances safely', () => {
    assert.equal(computeDistanceAttenuation(-5, 'siren'), 1);
    assert.equal(computeDistanceAttenuation(Number.NaN, 'siren'), 0);
    assert.equal(computeDistanceAttenuation(Number.POSITIVE_INFINITY, 'explosion'), 0);
  });

  it('computes 3D distance and spatial gain accurately', () => {
    const a = { x: 0, y: 0, z: 0 };
    const b = { x: 3, y: 4, z: 12 };
    assert.equal(computeDistanceBetween(a, b), 13);
    assert.equal(computeSpatialGain(a, b, 'explosion'), 1);
    assert.equal(computeSpatialGain(a, { x: 150, y: 0, z: 0 }, 'explosion'), 0);
  });
});
