import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRescueTeamHudSnapshot,
  buildRescueTeamPlan,
  createRescueTeamState,
  stepRescueTeamState,
} from './index.ts';

test('buildRescueTeamPlan creates deterministic 3-unit rescue team with vehicle artwork IDs', () => {
  const a = buildRescueTeamPlan({ seed: 909, mapId: 'kota', lang: 'id' });
  const b = buildRescueTeamPlan({ seed: 909, mapId: 'kota', lang: 'id' });
  assert.deepEqual(a, b);
  assert.equal(a.units.length, 3);
  assert.equal(a.guessPrompt.choices.length, 3);
  for (const ch of a.guessPrompt.choices) {
    assert.ok(ch.assetId, 'each choice must carry assetId for vehicle SVG illustration');
  }
  assert.equal(a.units.filter((u) => u.isFastest).length, 1);
});

test('stepRescueTeamState completes intro -> 3-2-1 -> act1 -> act2 fire out -> act3 wash -> finale -> done', () => {
  const plan = buildRescueTeamPlan({ seed: 55, mapId: 'kota_mini', lang: 'id' });
  let st = createRescueTeamState(plan);
  const seen = new Set<string>([st.phase]);
  let sawDispatch = false;
  let sawExtinguished = false;
  let sawWashStart = false;
  let sawWashDone = false;
  let sawFinale = false;

  for (let i = 0; i < 1200; i += 1) {
    const res = stepRescueTeamState(st, plan, 1 / 30);
    st = res.state;
    seen.add(st.phase);
    for (const ev of res.events) {
      if (ev.type === 'alarm_dispatch') sawDispatch = true;
      if (ev.type === 'fire_extinguished') sawExtinguished = true;
      if (ev.type === 'wash_start') sawWashStart = true;
      if (ev.type === 'wash_complete') sawWashDone = true;
      if (ev.type === 'finale_start') sawFinale = true;
    }
    if (st.phase === 'done') break;
  }

  assert.ok(seen.has('countdown'));
  assert.ok(seen.has('act1_alarm'));
  assert.ok(seen.has('act2_rescue'));
  assert.ok(seen.has('act3_wash'));
  assert.ok(sawDispatch && sawExtinguished && sawWashStart && sawWashDone && sawFinale);
  assert.equal(st.fireLevel, 0);
  assert.equal(st.washProgress, 1);
  assert.equal(st.phase, 'done');

  const hud = buildRescueTeamHudSnapshot(plan, st);
  assert.equal(hud.firePct, 0);
  assert.equal(hud.washPct, 100);
  assert.ok(hud.endCta, 'ending CTA must appear at finale/done');
});
