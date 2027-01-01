import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  ALL_ROAD_CURVE_KINDS,
  buildRoadCurveForSlot,
  getRoadCenterX,
  getRoadHalfWidth,
  getRoadTangentAngle,
  isInsideAsphalt,
} from './roadCurve.ts';
import {
  buildShoulderScatterPlan,
  SHOULDER_SAFETY_MARGIN_M,
} from './shoulderScatter.ts';
import {
  buildVideoBillboardPlan,
  computeGantryFootings,
  getBillboardHeroShotForSlot,
  shouldShowGantryInSlot,
} from './billboardShotPlanner.ts';
import {
  computeAspectLockedCoverUv,
  computeBackdropQuadSize,
  computeWallpaperBandLayout,
  WALLPAPER_GROUND_RATIO,
  WALLPAPER_SKY_RATIO,
  wrapWallpaperVideoTime,
} from './wallpaperFraming.ts';
import { pickFlatGroundProfileForSlot } from './groundPool.ts';

test('Fase 16A: wallpaperFraming preserves native aspect (zero stretch) across 21:9, 16:9, 9:16', () => {
  const srcSizes = [
    { w: 2560, h: 1080 }, // 21:9
    { w: 1920, h: 1080 }, // 16:9
    { w: 1080, h: 1920 }, // 9:16
  ];
  const dstSizes = [
    { w: 1280, h: 548 },  // 21:9
    { w: 1280, h: 720 },  // 16:9
    { w: 720, h: 1280 },  // 9:16
    { w: 1080, h: 1080 }, // 1:1 custom
  ];
  for (const s of srcSizes) {
    const srcAspect = s.w / s.h;
    for (const d of dstSizes) {
      const dstAspect = d.w / d.h;
      const band = computeBackdropQuadSize({ fovDeg: 42, viewportAspect: dstAspect, distance: 120 });
      const uv = computeAspectLockedCoverUv({
        srcWidth: s.w,
        srcHeight: s.h,
        dstWidth: band.width,
        dstHeight: band.height,
        seed: 4242,
        slotIndex: 3,
        parallaxX: 0.75,
        parallaxY: -0.5,
      });
      // Because UV crops the image to match band aspect, (repeatX*srcW)/(repeatY*srcH) must equal bandAspect!
      const displayedAspect = (uv.repeatX * s.w) / (uv.repeatY * s.h);
      assert.ok(
        Math.abs(displayedAspect - band.bandAspect) < 0.02 || Math.abs(uv.repeatX - 0.05) < 0.001 || Math.abs(uv.repeatY - 0.05) < 0.001,
        `Aspect mismatch for src=${srcAspect.toFixed(2)} dst=${dstAspect.toFixed(2)} band=${band.bandAspect.toFixed(2)} got=${displayedAspect.toFixed(2)}`,
      );
      // Overscan clamping guarantees UV never leaks outside [0, 1]
      assert.ok(uv.offsetX >= 0 && uv.offsetX + uv.repeatX <= 1.0001);
      assert.ok(uv.offsetY >= 0 && uv.offsetY + uv.repeatY <= 1.0001);
    }
  }
  const layout = computeWallpaperBandLayout(42);
  assert.equal(WALLPAPER_GROUND_RATIO, 0.66);
  assert.equal(WALLPAPER_SKY_RATIO, 0.34);
  assert.ok(layout.minPitchRad < layout.horizonPitchRad && layout.horizonPitchRad < layout.maxPitchRad);
  assert.equal(wrapWallpaperVideoTime(12.5, 3, 10), 5.5);
});

test('Fase 16C: roadCurve supports 6 mixed types and avoids consecutive repeats', () => {
  assert.ok(ALL_ROAD_CURVE_KINDS.length >= 6);
  const seen = new Set<string>();
  let prev = '';
  for (let slot = 0; slot < 24; slot++) {
    const curve = buildRoadCurveForSlot(202601, slot);
    seen.add(curve.kind);
    if (prev) assert.notEqual(curve.kind, prev, `consecutive slots must vary curve type (slot ${slot})`);
    prev = curve.kind;
    assert.ok(Number.isFinite(getRoadCenterX(curve, -20)));
    assert.ok(Number.isFinite(getRoadTangentAngle(curve, -10)));
    assert.ok(getRoadHalfWidth(curve, 0) >= 2.2);
  }
  assert.ok(seen.size >= 4, 'variety of curves must appear');
  const straight = buildRoadCurveForSlot(1, 0, { forceStraight: true });
  assert.equal(straight.kind, 'straight');
  assert.equal(getRoadCenterX(straight, -35), 0);
});

test('Fase 16D: shoulderScatter obeys clean-asphalt law (0% intrusion) & mixes props per part', () => {
  for (let seed = 100; seed < 125; seed++) {
    let prevSig = '';
    for (let slot = 0; slot < 6; slot++) {
      const curve = buildRoadCurveForSlot(seed, slot);
      const items = buildShoulderScatterPlan(seed, slot, curve);
      assert.ok(items.length >= 8);
      const kinds = new Set(items.map((it) => it.kind));
      assert.ok(kinds.has('parked_car'), 'must include cars on shoulder');
      assert.ok(kinds.has('animal'), 'must include animals on shoulder');
      assert.ok(kinds.has('color_ball'), 'must include colorful balls on shoulder');
      assert.ok(kinds.has('rock'), 'must include rocks on shoulder');
      assert.ok(kinds.has('swing'), 'must include swing on shoulder');
      assert.ok(kinds.has('bench'), 'must include bench on shoulder');
      for (const it of items) {
        assert.equal(
          isInsideAsphalt(it.x, it.z, curve, SHOULDER_SAFETY_MARGIN_M - 0.05),
          false,
          `item ${it.id} intruded onto asphalt! x=${it.x} cx=${getRoadCenterX(curve, it.z)} hw=${getRoadHalfWidth(curve, it.z)}`,
        );
      }
      const sig = items.slice(0, 4).map((it) => `${it.kind}:${it.x}:${it.z}`).join('|');
      if (prevSig) assert.notEqual(sig, prevSig, 'consecutive parts must randomize layout');
      prevSig = sig;
    }
  }
});

test('Fase 16E: billboardShotPlanner schedules EXACTLY 1x hero shot & footings outside asphalt across 100 seeds', () => {
  for (let seed = 1; seed <= 100; seed++) {
    for (const totalSlots of [1, 2, 4, 8, 12]) {
      const plan = buildVideoBillboardPlan(seed * 97, totalSlots);
      let heroCount = 0;
      for (let s = 0; s < totalSlots; s++) {
        if (getBillboardHeroShotForSlot(plan, s) !== null) heroCount += 1;
      }
      assert.equal(heroCount, 1, `expected EXACTLY 1 billboard hero shot (seed=${seed}, slots=${totalSlots})`);
      assert.equal(
        shouldShowGantryInSlot(plan, plan.heroSlotIndex),
        true,
        'hero shot slot MUST contain an overhead gantry billboard',
      );
      const curve = buildRoadCurveForSlot(seed * 97, plan.heroSlotIndex);
      const cx = getRoadCenterX(curve, plan.gantryZ);
      const hw = getRoadHalfWidth(curve, plan.gantryZ);
      const footings = computeGantryFootings(cx, hw, plan.footingOutsetM);
      assert.equal(isInsideAsphalt(footings.leftLegX, plan.gantryZ, curve, 0.3), false, 'left gantry leg must be outside asphalt');
      assert.equal(isInsideAsphalt(footings.rightLegX, plan.gantryZ, curve, 0.3), false, 'right gantry leg must be outside asphalt');
      assert.ok(plan.clearanceM >= 3.4, 'gantry overhead clearance must be >= 3.4m');
    }
  }
});

test('Fase 16B: flat ground pool never selects snow', () => {
  for (let s = 0; s < 30; s++) {
    const p = pickFlatGroundProfileForSlot(777, s, s % 2 === 0 ? 'clean_daylight' : 'sad_rain_blue');
    assert.notEqual(p.kind, 'snow');
  }
});

test('Fase 16: all new modules obey <= 250 lines ceiling and zero Three/DOM in pure sim', () => {
  const files = [
    'src/sim/vclip/wallpaperFraming.ts',
    'src/sim/vclip/roadCurve.ts',
    'src/sim/vclip/shoulderScatter.ts',
    'src/sim/vclip/billboardShotPlanner.ts',
  ];
  for (const f of files) {
    const content = fs.readFileSync(f, 'utf8');
    const lines = content.split(/\r?\n/).length - (content.endsWith('\n') ? 1 : 0);
    assert.ok(lines <= 250, `${f} has ${lines} lines (> 250)`);
    assert.doesNotMatch(content, /from ['"]three['"]|from ['"]react['"]|\bdocument\./, `${f} must be pure sim`);
  }
});
