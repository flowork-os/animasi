import test from 'node:test';
import assert from 'node:assert/strict';
import { VCLIP_ACTIONS_PLUGINS } from '../../vclip/registry.generated.ts';
import { isStandingPostureAction, resolveSongScenePlan } from './sceneSelector.ts';

test('Fase 15H Bug #3: max 2 consecutive standing scenes across 60 seeded songs', () => {
  const moods = ['galau_hujan', 'senja_nostalgia', 'night_drive_neon', 'ceria_musim_semi', 'fajar_damai', 'midnight_ballad'] as const;
  for (let i = 0; i < 60; i++) {
    const slots = Array.from({ length: 14 }, (_, idx) => ({
      slotIndex: idx,
      intervalSec: idx % 3 === 0 ? 4 : 8,
      energy01: idx % 4 === 2 ? 0.85 : 0.4,
      isChorus: idx % 4 === 2,
    }));
    const plan = resolveSongScenePlan({
      seed: 10000 + i * 7919,
      moodId: moods[i % moods.length],
      cast: i % 2 === 0 ? 'girl' : 'duo',
      slots,
      plugins: VCLIP_ACTIONS_PLUGINS,
    });
    let streak = 0;
    for (const s of plan) {
      if (isStandingPostureAction(s.actionId)) streak++;
      else streak = 0;
      assert.ok(streak <= 2, `song ${i} had standing streak ${streak} at slot ${s.slotIndex}`);
    }
  }
});
