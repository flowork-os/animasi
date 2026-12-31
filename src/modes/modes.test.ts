import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getModeFolderManifest,
  getModePlugin,
  getResolvedModeFolderProfile,
  listActiveModeIds,
  listModeFolderIds,
  listPlannedModeIds,
} from './loader.ts';
import { createModeManager } from './manager.ts';
import type { ModePlugin } from './types.ts';
import { getModeProfile } from '../sim/modeSandbox.ts';

describe('All 28 Isolated Mode Bundles (`src/modes/<id>/`)', () => {
  it('registers 28 active + 0 planned = 28 isolated mode folders', () => {
    const all = listModeFolderIds();
    const active = listActiveModeIds();
    const planned = listPlannedModeIds();
    assert.equal(all.length, 28);
    assert.equal(active.length, 28);
    assert.equal(planned.length, 0);

    for (const id of all) {
      const m = getModeFolderManifest(id);
      const p = getModePlugin(id);
      const resolved = getResolvedModeFolderProfile(id);
      assert.ok(m, `missing manifest for ${id}`);
      assert.ok(p, `missing plugin for ${id}`);
      assert.ok(resolved, `failed to resolve profile for ${id}`);
      assert.equal(m.id, id);
      assert.equal(p.id, id);
    }
  });

  it('splits battle_manual/battle_auto and edu_spell/edu_az/edu_shapes cleanly with ads enabled', () => {
    const bm = getResolvedModeFolderProfile('battle_manual')!;
    const ba = getResolvedModeFolderProfile('battle_auto')!;
    assert.equal(bm.player.manualControl, true);
    assert.equal(ba.player.manualControl, false);
    assert.equal(bm.ads.enabled, true);
    assert.equal(ba.ads.enabled, true);
    assert.equal(getModeProfile('battle').ads.enabled, true);
    assert.equal(getModeProfile('play_auto_run').ads.enabled, true);
    assert.equal(getModeProfile('play_free').ads.enabled, true);

    assert.equal(getResolvedModeFolderProfile('edu_spell')?.ads.policyKey, 'spell');
    assert.equal(getResolvedModeFolderProfile('edu_az')?.ads.policyKey, 'az');
    assert.equal(getResolvedModeFolderProfile('edu_shapes')?.ads.policyKey, 'shapes');
  });

  it('includes all 6 challenge mini-modes and 5 newly activated edu modes', () => {
    for (const id of [
      'challenge_obstacle',
      'challenge_police_chase',
      'challenge_elim_race',
      'challenge_convoy_escape',
      'challenge_melee_duel',
      'challenge_crash_race',
    ]) {
      assert.equal(getModeFolderManifest(id)?.category, 'challenge');
      assert.equal(getModeFolderManifest(id)?.status, 'active');
    }
    for (const id of [
      'edu_traffic_light',
      'edu_math_race',
      'edu_compare_race',
      'edu_habitat_sort',
      'edu_shadow_quiz',
    ]) {
      assert.equal(getModeFolderManifest(id)?.category, 'edu');
      assert.equal(getModeFolderManifest(id)?.status, 'active');
    }
    const sq = getResolvedModeFolderProfile('edu_shadow_quiz')!;
    assert.equal(sq.world.autoTraffic, false);
    assert.equal(sq.world.backgroundMovers, 'hide');
    assert.equal(sq.audio.eduQuiz, true);
    assert.equal(sq.audio.siren, true);
    assert.equal(sq.recording.defaultAspect, '9:16');
  });
});

describe('ModeManager Exclusive Single-Active-Mode Lock', () => {
  it('enforces strict Exit -> Flush -> Clear -> Enter sequence and rejects unknown ids', () => {
    const events: string[] = [];
    const mk = (id: string): ModePlugin => ({
      id,
      manifest: getModeFolderManifest(id)!,
      onEnter: () => events.push(`onEnter:${id}`),
      onTick: (_ctx, dt) => events.push(`onTick:${id}:${dt}`),
      onExit: () => events.push(`onExit:${id}`),
    });

    const mgr = createModeManager([mk('play_free'), mk('edu_guess_sound')], {
      flushTransientAudio: () => events.push('flush'),
      clearTransientCaches: () => events.push('clear'),
    });

    assert.equal(mgr.getActive(), null);
    mgr.switchTo('play_free');
    mgr.tick(0.016);
    // Re-entering same mode with no payload is a no-op
    mgr.switchTo('play_free');
    mgr.switchTo('edu_guess_sound');
    mgr.exitCurrent();

    assert.deepEqual(events, [
      'onEnter:play_free',
      'onTick:play_free:0.016',
      'onExit:play_free',
      'flush',
      'clear',
      'onEnter:edu_guess_sound',
      'onExit:edu_guess_sound',
      'flush',
      'clear',
    ]);
    assert.equal(mgr.getActive(), null);
    assert.throws(() => mgr.switchTo('nonexistent_mode'));
  });
});
