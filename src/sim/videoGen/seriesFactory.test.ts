import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildContentSeriesPresets,
  buildFactoryEndCta,
  buildHookBannerForConfig,
  isVideoGenEndCtaActive,
  isVideoGenHookActive,
  MAX_SERIES_COUNT,
  VIDEO_GEN_END_CTA_SEC,
  VIDEO_GEN_HOOK_SEC,
  type VideoGenConfig,
} from './index.ts';

const BASE_CFG: VideoGenConfig = {
  mode: 'crash_edu_race',
  mapId: 'random',
  actorId: 'random',
  lang: 'id',
  aspect: '9:16',
  resolution: '720p',
  fps: 30,
  durationSec: 60,
  includeAudio: true,
  includeMusic: true,
  includeHook: true,
};

const MAPS = ['mega_ramp', 'desert_rally', 'snow_peak', 'city_loop', 'jungle_run', 'volcano_ridge'];
const ACTORS = [
  { assetId: 'supercar_svj', name: 'Aventador SVJ' },
  { assetId: 'monster_truck', name: 'Monster Truck' },
  { assetId: 'fire_truck', name: 'Truk Pemadam' },
  { assetId: 'police_car', name: 'Mobil Polisi' },
  { assetId: 'city_bus', name: 'Bus Kota' },
];

test('buildContentSeriesPresets generates unique consecutive maps, varied actors, seeds, and hook/CTA flags', () => {
  const jobs = buildContentSeriesPresets({
    baseConfig: BASE_CFG,
    count: 6,
    availableMapIds: MAPS,
    availableActors: ACTORS,
    seed: 12345,
  });

  assert.equal(jobs.length, 6);
  const seenSeeds = new Set<number>();
  const seenMaps = new Set<string>();
  const seenFiles = new Set<string>();

  for (let i = 0; i < jobs.length; i++) {
    const job = jobs[i];
    assert.equal(job.index, i + 1);
    assert.equal(job.total, 6);
    assert.equal(job.hasHook, true);
    assert.equal(job.hasAdFallback, true);
    assert.equal(job.hasEndCta, true);
    assert.equal(job.config.includeHook, true);
    assert.ok(!seenSeeds.has(job.seed), 'Each episode seed must be unique');
    seenSeeds.add(job.seed);
    seenMaps.add(job.mapId);
    assert.ok(job.config.outputName && !seenFiles.has(job.config.outputName));
    seenFiles.add(job.config.outputName);
    if (i > 0) {
      assert.notEqual(job.mapId, jobs[i - 1].mapId, 'No consecutive duplicate maps allowed');
    }
  }
  assert.equal(seenMaps.size, 6);
});

test('buildContentSeriesPresets clamps count within 1..10 and supports English output', () => {
  const clamped = buildContentSeriesPresets({
    baseConfig: { ...BASE_CFG, lang: 'en', mode: 'tug_of_war', aspect: '16:9' },
    count: 25,
    availableMapIds: MAPS,
    availableActors: ACTORS,
  });
  assert.equal(clamped.length, MAX_SERIES_COUNT);
  for (let i = 1; i < clamped.length; i++) {
    assert.notEqual(clamped[i].mapId, clamped[i - 1].mapId);
  }
});

test('hook and end CTA timing helpers trigger cleanly for valid durations', () => {
  assert.equal(isVideoGenHookActive(0, true, 30), true);
  assert.equal(isVideoGenHookActive(VIDEO_GEN_HOOK_SEC - 0.01, true, 30), true);
  assert.equal(isVideoGenHookActive(VIDEO_GEN_HOOK_SEC, true, 30), false);
  assert.equal(isVideoGenHookActive(0.5, false, 30), false);
  assert.equal(isVideoGenHookActive(0.5, true, 6), false);

  assert.equal(isVideoGenEndCtaActive(60 - VIDEO_GEN_END_CTA_SEC - 0.1, true, 60), false);
  assert.equal(isVideoGenEndCtaActive(60 - VIDEO_GEN_END_CTA_SEC, true, 60), true);
  assert.equal(isVideoGenEndCtaActive(59.9, true, 60), true);
  assert.equal(isVideoGenEndCtaActive(59.9, false, 60), false);
});

test('buildHookBannerForConfig builds 2-choice for tug_of_war and 3-choice for other modes', () => {
  const tugHook = buildHookBannerForConfig({ ...BASE_CFG, mode: 'tug_of_war', lang: 'id' }, 0.1);
  assert.equal(tugHook.prompt.choices.length, 2);
  assert.ok(tugHook.flash01 > 0);
  assert.match(tugHook.subtitle, /LIKE/i);
  assert.match(tugHook.subtitle, /KOMEN/i);

  const eduHook = buildHookBannerForConfig({ ...BASE_CFG, mode: 'crash_edu_race', lang: 'en' }, 1.2, 'Police');
  assert.equal(eduHook.prompt.choices.length, 3);
  assert.equal(eduHook.flash01, 0);
  assert.match(eduHook.title, /ANSWER/i);

  const endCtaId = buildFactoryEndCta(BASE_CFG);
  assert.match(endCtaId.subline, /subscribe/i);
});
