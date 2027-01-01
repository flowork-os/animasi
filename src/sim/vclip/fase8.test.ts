import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyRandomStyleRoll,
  buildBatchProjectConfig,
  buildDefaultVClipStoryboard,
  buildSyntheticBeatGrid,
  buildUniqueDirectorSettings,
  DEFAULT_BOY_STYLE,
  DEFAULT_GIRL_STYLE,
  evaluateCharacterActing,
  evaluateDirectorFrame,
  evaluateVClipFrameState,
  filterActionsForIntroTest,
  getVClipVisualFilterCss,
  isOneShotVClipAction,
  resolveSongScenePlan,
  VCLIP_ACTIONS,
  VCLIP_CAMERAS,
  VCLIP_COLOR_GRADES,
  VCLIP_MOOD_LIST,
  VCLIP_SETPIECE_OPTIONS,
  VCLIP_WEATHERS,
  type VClipProjectConfig,
} from './index.ts';
import { MAP_IDS } from '../../maps/registry.generated.ts';
import {
  VCLIP_ACTIONS_PLUGINS,
  VCLIP_CAMERAS_PLUGINS,
  VCLIP_WEATHER_PLUGINS,
} from '../../vclip/registry.generated.ts';

function makeBaseConfig(): VClipProjectConfig {
  const dur = 120;
  return {
    title: 'Fase 8 Test',
    artist: 'VClip',
    moodId: 'fajar_damai',
    cast: 'duo',
    girlStyle: { ...DEFAULT_GIRL_STYLE },
    boyStyle: { ...DEFAULT_BOY_STYLE },
    vehicleId: 'sedan',
    carColor: '#cbd5e1',
    letterbox: true,
    lyricPosition: 'bottom_center',
    showTitleCard: true,
    lyrics: [],
    segments: buildDefaultVClipStoryboard(dur, 'fajar_damai', 'duo'),
    durationSec: dur,
    bpm: 96,
    beatTimesSec: buildSyntheticBeatGrid(dur, 96),
    director: { ...buildUniqueDirectorSettings(888), chaosMode4s: true, chaosIntervalSec: 4 },
  };
}

test('Fase 8 enriched catalogs reach exact target counts and valid CSS filters', () => {
  assert.equal(VCLIP_MOOD_LIST.length, 8);
  assert.equal(VCLIP_COLOR_GRADES.length, 10);
  assert.equal(VCLIP_CAMERAS.length, 22);
  assert.equal(VCLIP_WEATHERS.length, 11);
  assert.equal(VCLIP_ACTIONS.length, 168);
  assert.equal(VCLIP_ACTIONS_PLUGINS.length, 168);
  assert.equal(VCLIP_WEATHER_PLUGINS.length, 11);
  assert.ok(VCLIP_CAMERAS_PLUGINS.length >= 18);
  assert.equal(MAP_IDS.length, 31);
  assert.equal(VCLIP_SETPIECE_OPTIONS.length, 15); // none + 14 setpieces

  for (const g of VCLIP_COLOR_GRADES) {
    assert.ok(getVClipVisualFilterCss('cinematic_clean', g.id).length > 0);
  }
});

test('Fase 8 Uji Aksi Intro locks Intro slot bypassing chaos and restores normal after Intro', () => {
  const cfg = makeBaseConfig();
  cfg.director = {
    ...cfg.director!,
    chaosMode4s: true,
    introTest: {
      enabled: true,
      action: 'open_gate',
      camera: 'dolly_zoom',
      setpieceId: 'neon_konbini',
      filterMode: 'once',
    },
  };

  const introEnd = cfg.segments[0].endSec;
  const fIntro = evaluateVClipFrameState(cfg, 1.5);
  const dIntro = evaluateDirectorFrame(cfg, fIntro);
  assert.equal(fIntro.segment.action, 'open_gate');
  assert.equal(fIntro.segment.camera, 'dolly_zoom');
  assert.equal(fIntro.segment.setpieceId, 'neon_konbini');
  assert.equal(dIntro.activeCamera, 'dolly_zoom');
  assert.equal(dIntro.chaosActive, false);

  const fAfter = evaluateVClipFrameState(cfg, introEnd + 2.0);
  const dAfter = evaluateDirectorFrame(cfg, fAfter);
  assert.equal(dAfter.chaosActive, true);

  assert.ok(filterActionsForIntroTest(VCLIP_ACTIONS, 'once').every((a) => isOneShotVClipAction(a.id)));
  assert.ok(filterActionsForIntroTest(VCLIP_ACTIONS, 'loop').every((a) => !isOneShotVClipAction(a.id)));
  assert.ok(filterActionsForIntroTest(VCLIP_ACTIONS, 'duo').every((a) => Boolean(a.duoOnly)));
  assert.ok(filterActionsForIntroTest(VCLIP_ACTIONS, 'solo').every((a) => !a.duoOnly));
});

test('Fase 8 intro expressions adapt to song mood instead of forcing sad', () => {
  assert.equal(evaluateCharacterActing(1.0, 'intro', 'walk_normal', false, 0.2, 0, undefined, 'ceria_musim_semi').expression, 'happy');
  assert.equal(evaluateCharacterActing(1.0, 'intro', 'walk_normal', false, 0.2, 0, undefined, 'fajar_damai').expression, 'relieved');
  assert.equal(evaluateCharacterActing(1.0, 'intro', 'walk_normal', false, 0.2, 0, undefined, 'galau_hujan').expression, 'sad');
  assert.equal(evaluateCharacterActing(1.0, 'intro', 'walk_normal', false, 0.2, 0, undefined, 'senja_nostalgia').expression, 'longing');
  assert.equal(evaluateCharacterActing(1.0, 'intro', 'sit_think', false, 0.1, 0).expression, 'sad');
});

test('Fase 8 mood randomizer spans all 8 moods and strictly preserves locks.mood in roll and batch', () => {
  const base = makeBaseConfig();
  const seen = new Set<string>();
  for (let s = 1; s <= 120; s++) {
    seen.add(applyRandomStyleRoll(base, s * 17, {}).moodId);
  }
  assert.equal(seen.size, 8);

  const locked = applyRandomStyleRoll(base, 4242, { mood: true });
  assert.equal(locked.moodId, 'fajar_damai');

  const analysis = {
    durationSec: 120,
    bpm: 100,
    beatTimesSec: buildSyntheticBeatGrid(120, 100),
    energyCurve: new Array(120).fill(0.5),
    peakChorusStartSec: 40,
    peakChorusEndSec: 70,
  };
  const batchLocked = buildBatchProjectConfig(
    { ...base, director: { ...base.director!, locks: { mood: true } } },
    { id: 'p1', baseName: 'song', title: 'Song', audioName: 'song.mp3', lyricName: null, seed: 99991, outputs: ['full_16x9'] },
    '',
    analysis,
  );
  assert.equal(batchLocked.moodId, 'fajar_damai');
});

test('Fase 8 all 8 moods produce balanced non-empty plans with zero unknown actions', () => {
  const slots = Array.from({ length: 16 }, (_, slotIndex) => ({
    slotIndex, intervalSec: slotIndex % 3 === 0 ? 4 : 8, energy01: slotIndex % 4 === 2 ? 0.85 : 0.4, isChorus: slotIndex % 4 === 2,
  }));
  const knownIds = new Set<string>(VCLIP_ACTIONS.map((a) => a.id));
  for (const mood of VCLIP_MOOD_LIST) {
    const plan = resolveSongScenePlan({ seed: 202608, moodId: mood.id, cast: 'girl', slots, plugins: VCLIP_ACTIONS_PLUGINS });
    assert.equal(plan.length, slots.length);
    for (const s of plan) assert.ok(knownIds.has(s.actionId), `unknown action ${s.actionId}`);
  }
});
