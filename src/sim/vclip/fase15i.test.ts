import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { getEntityWorldYawForZDir } from './ambientPlan.ts';
import { computeShoulderActorMotion } from './motion.ts';
import { buildRoadCurveForSlot, getRoadCenterX, getRoadRelativeYaw, getRoadTangentAngle } from './roadCurve.ts';
import { isRoadSideHeroAction } from './shoulderScatter.ts';
import { computeBackdropQuadSize, computeWallpaperBandLayout, WALLPAPER_GROUND_RATIO, WALLPAPER_SKY_RATIO } from './wallpaperFraming.ts';
import { resolveProjectVisualDna, resolveVClipVisualDna } from './visualDna.ts';

describe('Fase 15I + Bug Fixes — Visual DNA, 34/66 Lock & Roadside Staging', () => {
  it('locks wallpaper sky ratio at exact 34% and ground at 66%', () => {
    assert.equal(WALLPAPER_SKY_RATIO, 0.34);
    assert.equal(WALLPAPER_GROUND_RATIO, 0.66);
    const layout = computeWallpaperBandLayout(42);
    assert.ok(layout.horizonPitchRad < 0, 'Horizon pitch must tilt downward to place horizon at 34% from top');
    const quad = computeBackdropQuadSize({ fovDeg: 42, viewportAspect: 16 / 9, distance: 120 });
    assert.ok(quad.bandAspect > 3.5);
  });

  it('flags swing, bench, campfire, meteor mat, and cafe actions strictly as roadside (never asphalt)', () => {
    for (const a of ['sit_swing', 'duo_swing', 'duo_campfire', 'duo_cafe_date', 'duo_meteor_shower', 'duo_picnic', 'paint_canvas', 'write_letter', 'sit_bench']) {
      assert.equal(isRoadSideHeroAction(a), true, `${a} must be staged off asphalt`);
    }
    for (const a of ['drive_cruise', 'walk_sad', 'run_away', 'stand_idle']) {
      assert.equal(isRoadSideHeroAction(a), false, `${a} belongs on the road`);
    }
  });

  it('aligns shoulder vehicle/animal (-Z nose) and hero car (+Z nose) forward with travel direction across curves', () => {
    for (let slot = 0; slot < 6; slot++) {
      const curve = buildRoadCurveForSlot(12345, slot);
      for (const z of [-24, -8, 0, 8]) {
        const eps = 0.5;
        for (const dir of [-1, 1] as const) {
          const tx = getRoadCenterX(curve, z + dir * eps) - getRoadCenterX(curve, z);
          const tz = dir * eps;
          const tLen = Math.hypot(tx, tz);
          // Shoulder entity has local nose at (0, 0, -1)
          const shYaw = -getRoadRelativeYaw(curve, z) + getEntityWorldYawForZDir(dir);
          const sx = -Math.sin(shYaw);
          const sz = -Math.cos(shYaw);
          const shDot = (sx * tx + sz * tz) / tLen;
          assert.ok(shDot > 0.96, `slot=${slot} z=${z} dir=${dir} shoulder entity faces backward (dot=${shDot.toFixed(3)})`);
        }
        // Hero car has local nose at (0, 0, +1) driving toward -Z
        const hTx = getRoadCenterX(curve, z - eps) - getRoadCenterX(curve, z);
        const hTz = -eps;
        const hLen = Math.hypot(hTx, hTz);
        const hYaw = getRoadTangentAngle(curve, z);
        const hx = Math.sin(hYaw);
        const hz = Math.cos(hYaw);
        const hDot = (hx * hTx + hz * hTz) / hLen;
        assert.ok(hDot > 0.96, `slot=${slot} z=${z} hero car faces backward (dot=${hDot.toFixed(3)})`);
      }
    }
  });

  it('prevents secondary vehicles and animals from matching hero speed (no sticking/gluing)', () => {
    for (const heroSpeed of [0, 1.35, 2.15, 4.8, 5.4, 14.5]) {
      for (const side of [-1, 1] as const) {
        for (const index of [0, 1, 2, 3]) {
          for (const phase of [0, 0.35, 0.72]) {
            const v = computeShoulderActorMotion({ kind: 'vehicle', side, phase, heroSpeedMps: heroSpeed, index });
            const vRel = Math.abs(v.dir * v.speedMps + heroSpeed);
            assert.ok(vRel >= 5.0, `vehicle stuck next to hero! hero=${heroSpeed} side=${side} vRel=${vRel.toFixed(2)}`);
            const a = computeShoulderActorMotion({ kind: 'animal', side, phase, heroSpeedMps: heroSpeed, index });
            const aRel = Math.abs(a.dir * a.speedMps + heroSpeed);
            assert.ok(aRel >= 2.2, `animal stuck next to hero! hero=${heroSpeed} side=${side} aRel=${aRel.toFixed(2)}`);
          }
        }
      }
    }
  });

  it('produces deterministic DNA and high uniqueness across 500 distinct user keys', () => {
    const a = resolveVClipVisualDna('channel-jakarta-01', 120);
    const b = resolveVClipVisualDna('channel-jakarta-01', 120);
    assert.deepEqual(a, b);
    const fingerprints = new Set<string>();
    const hashes = new Set<number>();
    for (let i = 0; i < 500; i++) {
      const dna = resolveVClipVisualDna(`creator_${i}_vclip`, 90 + (i % 60));
      fingerprints.add(dna.fingerprint);
      hashes.add(dna.hash);
    }
    assert.equal(hashes.size, 500);
    assert.ok(fingerprints.size >= 480);
  });

  it('keeps EQ, silhouette, and BPM pacing parameters inside safe visual bounds', () => {
    for (let i = 0; i < 120; i++) {
      const dna = resolveVClipVisualDna(`bound_${i}`, 40 + i * 2);
      assert.ok(dna.eqBarCount >= 12 && dna.eqBarCount <= 32);
      assert.ok(dna.eqOpacity01 >= 0.38 && dna.eqOpacity01 <= 0.88);
      assert.ok(dna.eqHeightScale >= 0.72 && dna.eqHeightScale <= 1.35);
      assert.ok(dna.silhouetteScaleX >= 0.94 && dna.silhouetteScaleX <= 1.06);
      assert.ok(dna.silhouetteScaleY >= 0.94 && dna.silhouetteScaleY <= 1.08);
      assert.ok(dna.bpmPacingMul >= 0.82 && dna.bpmPacingMul <= 1.32);
    }
    assert.equal(resolveProjectVisualDna({ visualDnaEnabled: false }), null);
  });

  it('keeps pure sim free of Three/DOM imports and enforces <= 250 lines hard cap', () => {
    const pureSrc = readFileSync('src/sim/vclip/visualDna.ts', 'utf8');
    assert.ok(!/from\s+['"](three|react)['"]|document\.|window\./.test(pureSrc));
    for (const f of [
      'src/sim/vclip/visualDna.ts',
      'src/vclip/skies/wallpaperBand.ts',
      'src/vclip/cameras/wallpaperCamera.ts',
      'src/vclip/stages/shoulderPropsHost.ts',
      'src/vclip/stages/curvedRoadMesh.ts',
      'src/vclip/ambient/livingAmbientHost.ts',
      'src/engine/vclip/vclipWallpaperOrchestrator.ts',
      'src/engine/vclip/vclipStage.ts',
    ]) {
      const lines = readFileSync(f, 'utf8').trimEnd().split('\n').length;
      assert.ok(lines <= 250, `${f} has ${lines} lines (> 250 hard cap)`);
    }
  });
});
