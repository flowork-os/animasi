import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAudioCuesFromTourEvents,
  buildMusicDuckWindows,
  buildVideoGenPlan,
  computeEtaSec,
  getVideoGenModeMeta,
  resolveColorAudioUrl,
  resolveCountAudioUrl,
  resolveLetterAudioUrl,
  resolveTourEventAudioUrl,
  resolveVideoDimensions,
  sanitizeAudioCuesForDuration,
  VIDEO_GEN_MODES,
} from './index.ts';
import type { TourMomentEvent, TourMomentSpec } from '../tourMoments/defs.ts';

function dummyMoment(overrides: Partial<TourMomentSpec> = {}): TourMomentSpec {
  return {
    id: 'tm_test',
    kind: 'color_splash',
    segmentIndex: 0,
    x: 0, z: 0, rotY: 0, distAlongTour: 0, segmentLength: 40,
    triggerRadiusM: 6, approachRadiusM: 10,
    titleId: 'TEST', titleEn: 'TEST', promptId: 'P', promptEn: 'P', doneId: 'D', doneEn: 'D',
    ...overrides,
  };
}

test('resolveVideoDimensions keeps strictly even desktop 16:9 and Shorts 9:16 resolutions up to 8K', () => {
  assert.deepEqual(resolveVideoDimensions('16:9', '720p'), { width: 1280, height: 720 });
  assert.deepEqual(resolveVideoDimensions('16:9', '1080p'), { width: 1920, height: 1080 });
  assert.deepEqual(resolveVideoDimensions('16:9', '2k'), { width: 2560, height: 1440 });
  assert.deepEqual(resolveVideoDimensions('16:9', '4k'), { width: 3840, height: 2160 });
  assert.deepEqual(resolveVideoDimensions('16:9', '8k'), { width: 7680, height: 4320 });
  assert.deepEqual(resolveVideoDimensions('9:16', '720p'), { width: 720, height: 1280 });
  assert.deepEqual(resolveVideoDimensions('9:16', '1080p'), { width: 1080, height: 1920 });
  assert.deepEqual(resolveVideoDimensions('9:16', '2k'), { width: 1440, height: 2560 });
  assert.deepEqual(resolveVideoDimensions('9:16', '4k'), { width: 2160, height: 3840 });
  assert.deepEqual(resolveVideoDimensions('9:16', '8k'), { width: 4320, height: 7680 });
});

test('buildVideoGenPlan computes deterministic totalFrames, dt, bitrate, size, and mobile warning', () => {
  const shortPlan = buildVideoGenPlan({
    mode: 'az', mapId: 'padang', lang: 'id', aspect: '16:9',
    resolution: '720p', fps: 30, durationSec: 60, includeAudio: true, includeMusic: true,
  });
  assert.equal(shortPlan.totalFrames, 1800);
  assert.equal(shortPlan.dt, 1 / 30);
  assert.equal(shortPlan.width, 1280);
  assert.equal(shortPlan.height, 720);
  assert.equal(shortPlan.mobileWarning, false);
  assert.ok(shortPlan.estimatedSizeMb > 10 && shortPlan.estimatedSizeMb < 40);
  assert.equal(shortPlan.fileName, 'auto-az-padang-hd-16x9-60s-30fps.mp4');

  const longHd = buildVideoGenPlan({
    mode: 'shapes', mapId: 'random', lang: 'en', aspect: '9:16',
    resolution: '1080p', fps: 60, durationSec: 300, includeAudio: true, includeMusic: false,
  });
  assert.equal(longHd.totalFrames, 18000);
  assert.equal(longHd.mobileWarning, true);
  assert.equal(longHd.recommendStreaming, true);
  assert.equal(longHd.fileName, 'shapes-random-map-shorts-9x16-1080p-300s-60fps.mp4');
  assert.equal(computeEtaSec(9000, 18000, 30), 30);

  const plan4k = buildVideoGenPlan({
    mode: 'crash_race', mapId: 'mega_ramp', lang: 'id', aspect: '16:9',
    resolution: '4k', fps: 30, durationSec: 60, includeAudio: true, includeMusic: true,
  });
  assert.equal(plan4k.width, 3840);
  assert.equal(plan4k.height, 2160);
  assert.equal(plan4k.highResWarning, true);
  assert.equal(plan4k.recommendStreaming, true);
  assert.ok(plan4k.fileName.includes('-4k-'));

  const plan8k = buildVideoGenPlan({
    mode: 'domino_chain', mapId: 'sirkuit', lang: 'id', aspect: '16:9',
    resolution: '8k', fps: 30, durationSec: 30, includeAudio: true, includeMusic: false,
  });
  assert.equal(plan8k.width, 7680);
  assert.equal(plan8k.height, 4320);
  assert.ok(plan8k.videoBitrateBps > plan4k.videoBitrateBps);
  assert.equal(plan8k.highResWarning, true);
  assert.equal(plan8k.recommendStreaming, true);
  assert.ok(plan8k.fileName.includes('-8k-'));
});

test('audioTimeline maps real TourMomentEvents to public/sfx/edu URLs and merges ducking windows', () => {
  const events: TourMomentEvent[] = [
    { type: 'letter_checkpoint', checkpoint: { letter: 'A', distAlongTour: 0 }, index: 0 },
    { type: 'bridge_plank_drop', moment: dummyMoment({ kind: 'bridge_count' }), count: 3, total: 5 },
    { type: 'color_splash_enter', moment: dummyMoment({ colorNameEn: 'Red' }), colorHex: '#ef4444' },
    { type: 'animal_cross_start', moment: dummyMoment({ kind: 'animal_crossing', crossingAnimalId: 'cow' }) },
    { type: 'rocket_launch', moment: dummyMoment({ kind: 'rocket_countdown' }) },
  ];
  assert.equal(resolveTourEventAudioUrl(events[0], 'id'), '/sfx/edu/huruf_id/A/huruf_id_A.mp3');
  assert.equal(resolveTourEventAudioUrl(events[1], 'en'), '/sfx/edu/angka_en/3/angka_en_3.mp3');
  assert.equal(resolveTourEventAudioUrl(events[2], 'id'), '/sfx/edu/warna_id/red/warna_id_red.mp3');
  assert.equal(resolveTourEventAudioUrl(events[3], 'en'), '/sfx/edu/hewan/cow/hewan_en_cow.mp3');
  assert.equal(resolveTourEventAudioUrl(events[4], 'id'), '/sfx/aksi/sorak/cheer_01.wav');

  const c1 = buildAudioCuesFromTourEvents([events[0]], 1.0, 'id', 0);
  const c2 = buildAudioCuesFromTourEvents([events[1]], 1.6, 'id', 1);
  const c3 = buildAudioCuesFromTourEvents([events[4]], 4.0, 'id', 2);
  const ducks = buildMusicDuckWindows([...c1, ...c2, ...c3], 0.2, 1.0);
  assert.equal(ducks.length, 1, 'overlapping voice cues should merge into one smooth duck window');
  assert.equal(ducks[0].gain, 0.2);

  const bounded = sanitizeAudioCuesForDuration([...c1, ...c3], 3.0);
  assert.equal(bounded.length, 1);
});

test('VIDEO_GEN_MODES covers all 20 Automatic modes with actor filename tag and audio URL helpers', () => {
  assert.equal(VIDEO_GEN_MODES.length, 20);
  const ids = new Set(VIDEO_GEN_MODES.map((m) => m.id));
  for (const required of [
    'az', 'custom_az', 'shapes', 'spell', 'quiz', 'guess_sound',
    'shadow_quiz', 'colors', 'garage_match', 'convoy_order', 'battle', 'crash_race', 'crash_edu_race', 'escape_run', 'tug_of_war', 'domino_chain', 'squeeze_gate', 'fragile_bridge', 'rescue_team', 'track',
  ] as const) {
    assert.ok(ids.has(required), `missing mode ${required}`);
    assert.equal(getVideoGenModeMeta(required).id, required);
  }
  const battlePlan = buildVideoGenPlan({
    mode: 'battle', mapId: 'padang', actorId: 'suv_red', lang: 'id',
    aspect: '16:9', resolution: '720p', fps: 30, durationSec: 45, includeAudio: true, includeMusic: true,
  });
  assert.ok(battlePlan.fileName.includes('tempur-ai'));
  assert.ok(battlePlan.fileName.includes('suv_red'));
  assert.equal(resolveCountAudioUrl(3, 'id'), '/sfx/edu/angka_id/3/angka_id_3.mp3');
  assert.equal(resolveLetterAudioUrl('B', 'en'), '/sfx/edu/huruf_en/B/huruf_en_B.mp3');
  assert.equal(resolveColorAudioUrl('red', 'id'), '/sfx/edu/warna_id/red/warna_id_red.mp3');
});
