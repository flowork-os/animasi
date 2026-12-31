import test from 'node:test';
import assert from 'node:assert/strict';
import { MAP_IDS } from '../../maps/registry.generated.ts';
import { TOUR_SCENE_LIST } from '../../scenes/registry.generated.ts';
import { buildPresetObjects } from '../catalog.ts';
import { buildAutoTourWaypoints } from '../edu/quiz.ts';
import { buildTourMomentsPlan, rerollTourMomentsForLoop } from '../tourMoments/index.ts';

const ALL_COMPLETED_SCENE_IDS = TOUR_SCENE_LIST.map((m) => m.id).sort();

test('all 25 maps include every completed roadmap scene (16/16) in both Auto A-Z and Shape Tour with safe spacing', () => {
  assert.equal(ALL_COMPLETED_SCENE_IDS.length, 16, 'expected all 16 completed Batch 1 + Batch 2 + Fase 3 scenes');

  for (let mIdx = 0; mIdx < MAP_IDS.length; mIdx += 1) {
    const mapId = MAP_IDS[mIdx];
    const objects = buildPresetObjects(mapId);

    for (const kind of ['az', 'shapes'] as const) {
      const tour = buildAutoTourWaypoints(objects, kind, { x: 0, z: 0 });
      const plan = buildTourMomentsPlan({
        kind,
        lang: 'id',
        runnerId: 'runner_1',
        waypoints: tour.waypoints,
        loopClosed: true,
        seed: 4001 + mIdx * 37 + (kind === 'shapes' ? 19 : 0),
        seq: mIdx + 1,
      });

      const presentIds: string[] = [...new Set(plan.moments.map((m) => m.kind))].sort();
      assert.deepEqual(
        presentIds,
        ALL_COMPLETED_SCENE_IDS,
        `map ${mapId} (${kind}) missing scenes: ${ALL_COMPLETED_SCENE_IDS.filter((id) => !presentIds.includes(id)).join(', ')}`,
      );
      assert.equal(plan.moments.length, 16, `map ${mapId} (${kind}) should schedule each scene once per episode`);

      for (let i = 1; i < plan.moments.length; i += 1) {
        const prev = plan.moments[i - 1];
        const curr = plan.moments[i];
        assert.notEqual(curr.kind, prev.kind, `map ${mapId} (${kind}) had back-to-back ${curr.kind}`);
        const gap = curr.distAlongTour - prev.distAlongTour;
        assert.ok(gap >= 20, `map ${mapId} (${kind}) scenes ${prev.kind} & ${curr.kind} too close (${gap.toFixed(1)}m)`);
      }
    }
  }
});

test('custom word A-Z routes include all 13 completed roadmap scenes plus word_complete celebrations', () => {
  const objects = buildPresetObjects('padang');
  const tour = buildAutoTourWaypoints(objects, 'az', { x: 0, z: 0 }, 'JERUK,BUNGA,KOPI');
  const plan = buildTourMomentsPlan({
    kind: 'az',
    lang: 'id',
    runnerId: 'runner_1',
    waypoints: tour.waypoints,
    customAzInput: 'JERUK,BUNGA,KOPI',
    customWords: tour.customWords,
    wordRoutes: tour.wordRoutes,
    letterWaypoints: tour.letterWaypoints,
    loopClosed: true,
    seed: 909,
    seq: 1,
  });

  const sceneKinds = new Set(plan.moments.map((m) => m.kind));
  for (const sceneId of ALL_COMPLETED_SCENE_IDS) {
    assert.ok(sceneKinds.has(sceneId as typeof plan.moments[number]['kind']), `custom word route missing ${sceneId}`);
  }
  assert.deepEqual(
    plan.moments.filter((m) => m.kind === 'word_complete').map((m) => m.wordLabel),
    ['JERUK', 'BUNGA', 'KOPI'],
  );

  // Verify loop reroll works cleanly with all 13 scenes active
  const nextLap = rerollTourMomentsForLoop(plan, 1);
  assert.equal(nextLap.moments.length, plan.moments.length);
  const nextColor = nextLap.moments.find((m) => m.kind === 'color_splash')?.colorHex;
  assert.ok(nextColor, 'rerolled lap keeps valid splash color payload');
});
