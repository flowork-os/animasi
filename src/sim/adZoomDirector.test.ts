import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AD_ZOOM_HOLD_SEC,
  AD_ZOOM_TOTAL_SEC,
  AD_ZOOM_TRANSITION_SEC,
  INITIAL_AD_ZOOM_DELAY_SEC,
  MAX_AD_ZOOM_INTERVAL_SEC,
  MIN_AD_ZOOM_INTERVAL_SEC,
  computeAdBillboardZoomCamera,
  createAdZoomState,
  isAdZoomSurfaceModeEligible,
  selectBestAdZoomTarget,
  stepAdZoomDirector,
  type AdZoomCandidate,
} from './adZoomDirector.ts';
import { DEFAULT_BATTLE_SETTINGS, DEFAULT_HERO_USERNAME } from './battle.ts';

const sampleCandidates: AdZoomCandidate[] = [
  {
    instanceId: 'ad_a',
    x: 20,
    y: 0,
    z: 10,
    rotationY: 0,
    boardCenterY: 5.5,
    boardW: 9,
    boardH: 5,
    visible: true,
    smashed: false,
    doubleSided: true,
    placementKind: 'side',
  },
  {
    instanceId: 'ad_b',
    x: -35,
    y: 0,
    z: 20,
    rotationY: Math.PI * 0.5,
    boardCenterY: 6.2,
    boardW: 6,
    boardH: 10,
    visible: true,
    smashed: false,
    doubleSided: true,
    placementKind: 'shorts_gate',
  },
  {
    instanceId: 'ad_decal',
    x: 5,
    y: 0,
    z: 5,
    rotationY: 0,
    boardCenterY: 0.1,
    boardW: 8,
    boardH: 8,
    visible: true,
    smashed: false,
    doubleSided: false,
    placementKind: 'road_decal',
  },
];

test('isAdZoomSurfaceModeEligible allows battle, track, free, and manual only', () => {
  assert.equal(isAdZoomSurfaceModeEligible('battle'), true);
  assert.equal(isAdZoomSurfaceModeEligible('track'), true);
  assert.equal(isAdZoomSurfaceModeEligible('free'), true);
  assert.equal(isAdZoomSurfaceModeEligible('manual'), true);
  assert.equal(isAdZoomSurfaceModeEligible('spell'), false);
  assert.equal(isAdZoomSurfaceModeEligible(undefined), false);
  assert.equal(isAdZoomSurfaceModeEligible(null), false);
});

test('selectBestAdZoomTarget skips road decals, smashed ads, and avoids immediate repeats', () => {
  const focus = { x: 0, y: 0, z: 0 };
  const first = selectBestAdZoomTarget(sampleCandidates, focus, null);
  assert.equal(first?.instanceId, 'ad_a');

  const second = selectBestAdZoomTarget(sampleCandidates, focus, 'ad_a');
  assert.equal(second?.instanceId, 'ad_b');

  const onlySmashed = sampleCandidates.map((c) => ({ ...c, smashed: true }));
  assert.equal(selectBestAdZoomTarget(onlySmashed, focus, null), null);
});

test('computeAdBillboardZoomCamera faces the readable side nearest the player and fits 9:16 & 16:9', () => {
  const ad = sampleCandidates[0];
  // Player in front (+Z)
  const frontPose = computeAdBillboardZoomCamera(ad, { x: 20, y: 0, z: 30 }, 52, false);
  assert.ok(frontPose.camPos.z > ad.z, 'camera should stand on +Z side when player is at +Z');
  assert.equal(frontPose.lookAt.y, ad.y + ad.boardCenterY);

  // Player behind (-Z) on double-sided billboard should approach -Z side
  const backPose = computeAdBillboardZoomCamera(ad, { x: 20, y: 0, z: -30 }, 52, false);
  assert.ok(backPose.camPos.z < ad.z, 'double-sided camera should approach nearer -Z side');

  // 9:16 vertical frame pulls back farther for wide boards so edges do not crop
  const shortPose = computeAdBillboardZoomCamera(ad, { x: 20, y: 0, z: 30 }, 52, true);
  assert.ok(
    Math.abs(shortPose.camPos.z - ad.z) > Math.abs(frontPose.camPos.z - ad.z),
    '9:16 crop should frame wider billboard from farther distance',
  );
});

test('stepAdZoomDirector waits initial delay, smoothly eases in/hold/out, and schedules cooldown', () => {
  const focus = { x: 0, y: 0, z: 0 };
  let st = createAdZoomState();

  st = stepAdZoomDirector(st, { nowSec: 0, eligible: true, blocked: false, candidates: sampleCandidates, focusPos: focus, seed: 1 });
  assert.equal(st.phase, 'idle');
  assert.equal(st.nextTriggerAt, INITIAL_AD_ZOOM_DELAY_SEC);

  st = stepAdZoomDirector(st, { nowSec: INITIAL_AD_ZOOM_DELAY_SEC - 1, eligible: true, blocked: false, candidates: sampleCandidates, focusPos: focus, seed: 1 });
  assert.equal(st.phase, 'idle');
  assert.equal(st.blend, 0);

  st = stepAdZoomDirector(st, { nowSec: INITIAL_AD_ZOOM_DELAY_SEC, eligible: true, blocked: false, candidates: sampleCandidates, focusPos: focus, seed: 1 });
  assert.equal(st.phase, 'zooming');
  assert.equal(st.targetInstanceId, 'ad_a');

  // Mid ease-in
  st = stepAdZoomDirector(st, {
    nowSec: INITIAL_AD_ZOOM_DELAY_SEC + AD_ZOOM_TRANSITION_SEC * 0.5,
    eligible: true,
    blocked: false,
    candidates: sampleCandidates,
    focusPos: focus,
    seed: 1,
  });
  assert.ok(st.blend > 0.4 && st.blend < 0.6);

  // Mid hold
  st = stepAdZoomDirector(st, {
    nowSec: INITIAL_AD_ZOOM_DELAY_SEC + AD_ZOOM_TRANSITION_SEC + AD_ZOOM_HOLD_SEC * 0.5,
    eligible: true,
    blocked: false,
    candidates: sampleCandidates,
    focusPos: focus,
    seed: 1,
  });
  assert.equal(st.blend, 1);

  // Complete -> returns idle with cooldown interval
  const endAt = INITIAL_AD_ZOOM_DELAY_SEC + AD_ZOOM_TOTAL_SEC + 0.05;
  st = stepAdZoomDirector(st, { nowSec: endAt, eligible: true, blocked: false, candidates: sampleCandidates, focusPos: focus, seed: 2 });
  assert.equal(st.phase, 'idle');
  assert.equal(st.blend, 0);
  assert.equal(st.lastInstanceId, 'ad_a');
  assert.ok(st.nextTriggerAt >= endAt + MIN_AD_ZOOM_INTERVAL_SEC);
  assert.ok(st.nextTriggerAt <= endAt + MAX_AD_ZOOM_INTERVAL_SEC);
});

test('stepAdZoomDirector cancels immediately when blocked or ineligible', () => {
  const focus = { x: 0, y: 0, z: 0 };
  let st = stepAdZoomDirector(createAdZoomState(), {
    nowSec: 0,
    eligible: true,
    blocked: false,
    candidates: sampleCandidates,
    focusPos: focus,
  });
  st = stepAdZoomDirector(st, {
    nowSec: INITIAL_AD_ZOOM_DELAY_SEC,
    eligible: true,
    blocked: false,
    candidates: sampleCandidates,
    focusPos: focus,
  });
  assert.equal(st.phase, 'zooming');

  const blockedSt = stepAdZoomDirector(st, {
    nowSec: INITIAL_AD_ZOOM_DELAY_SEC + 0.5,
    eligible: true,
    blocked: true,
    candidates: sampleCandidates,
    focusPos: focus,
  });
  assert.equal(blockedSt.phase, 'idle');
  assert.equal(blockedSt.blend, 0);

  const exitSt = stepAdZoomDirector(st, {
    nowSec: INITIAL_AD_ZOOM_DELAY_SEC + 0.5,
    eligible: false,
    blocked: false,
    candidates: sampleCandidates,
    focusPos: focus,
  });
  assert.equal(exitSt.initialized, false);
  assert.equal(exitSt.phase, 'idle');
});

test('DEFAULT_BATTLE_SETTINGS sets heroUsername to awenkaudico and checks all advanced options', () => {
  assert.equal(DEFAULT_HERO_USERNAME, 'awenkaudico');
  assert.equal(DEFAULT_BATTLE_SETTINGS.heroUsername, 'awenkaudico');
  assert.equal(DEFAULT_BATTLE_SETTINGS.autoDirector, true);
  assert.equal(DEFAULT_BATTLE_SETTINGS.waveMode, true);
  assert.equal(DEFAULT_BATTLE_SETTINGS.killCamSlowMo, true);
  assert.equal(DEFAULT_BATTLE_SETTINGS.spawnCoverProps, true);
  assert.equal(DEFAULT_BATTLE_SETTINGS.airDrops, true);
  assert.equal(DEFAULT_BATTLE_SETTINGS.airstrikeMode, true);
  assert.equal(DEFAULT_BATTLE_SETTINGS.ragdollKo, true);
  assert.equal(DEFAULT_BATTLE_SETTINGS.openingHook, true);
  assert.equal(DEFAULT_BATTLE_SETTINGS.bossTelegraphs, true);
  assert.equal(DEFAULT_BATTLE_SETTINGS.destructibleCover, true);
  assert.equal(DEFAULT_BATTLE_SETTINGS.comboEvolution, true);
  assert.equal(DEFAULT_BATTLE_SETTINGS.targetRoblox, true);
  assert.equal(DEFAULT_BATTLE_SETTINGS.targetMonsters, true);
  assert.equal(DEFAULT_BATTLE_SETTINGS.targetGanks, true);
  assert.equal(DEFAULT_BATTLE_SETTINGS.targetCars, true);
  assert.equal(DEFAULT_BATTLE_SETTINGS.mutualFire, true);
  assert.equal(DEFAULT_BATTLE_SETTINGS.wideSpread, true);
});
